"""OIDC login with Authentik, as an extra next to the local login.

Flow: GET /login redirects to Authentik (Authorization Code + PKCE; state,
nonce and the PKCE verifier live in a short-lived signed cookie). GET
/callback validates the ID token, matches an EXISTING user by verified email
(never creates one) and issues the same access/refresh pair as POST
/api/auth/login, including the HttpOnly refresh_token cookie. The tokens go
back to the SPA in the URL *fragment* (never sent to a server, never logged).

The browser reaches these routes through the Next.js route handler
frontend/app/api/oidc/[action]/route.ts (same origin as the app, so the
cookies end up on the right host). The bot (X-Bot-Api-Key) and the webhooks
are untouched by this module.
"""

import logging
from urllib.parse import urlencode, urlsplit

from authlib.integrations.base_client.errors import OAuthError
from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.limiter import limiter
from app.core.security import create_access_token, create_refresh_token
from app.database import get_db
from app.models.user import User
from app.routers.auth import _set_refresh_cookie

logger = logging.getLogger(__name__)
security_logger = logging.getLogger("security")

router = APIRouter(prefix="/api/auth/oidc", tags=["auth"])

_PROVIDER = "authentik"
_oauth: OAuth | None = None


def get_oidc_client():
    """Lazily-built Authlib client (discovery is fetched on first use).
    A function so tests can replace it with a fake provider."""
    global _oauth
    if _oauth is None:
        _oauth = OAuth()
        _oauth.register(
            name=_PROVIDER,
            server_metadata_url=settings.OIDC_DISCOVERY_URL,
            client_id=settings.OIDC_CLIENT_ID,
            client_secret=settings.OIDC_CLIENT_SECRET,
            client_kwargs={"scope": "openid email profile", "code_challenge_method": "S256"},
        )
    return _oauth.create_client(_PROVIDER)


def _require_enabled() -> None:
    if not settings.OIDC_ENABLED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")


def _app_origin() -> str:
    """Origin the browser uses for the app, taken from the redirect URI."""
    parts = urlsplit(settings.OIDC_REDIRECT_URI)
    return f"{parts.scheme}://{parts.netloc}"


def _fail(code: str) -> RedirectResponse:
    """The browser is mid-redirect, so errors go back to the login page as a
    short code (the SPA maps it to a message) instead of raw JSON."""
    return RedirectResponse(f"{_app_origin()}/login?{urlencode({'oidc_error': code})}", status_code=303)


@router.get("/config")
async def oidc_config() -> dict[str, bool]:
    """Public: lets the login page decide whether to show the button."""
    return {"enabled": settings.OIDC_ENABLED}


@router.get("/login")
@limiter.limit("20/minute")
async def oidc_login(request: Request):
    _require_enabled()
    return await get_oidc_client().authorize_redirect(request, settings.OIDC_REDIRECT_URI)


@router.get("/callback")
@limiter.limit("20/minute")
async def oidc_callback(request: Request, db: AsyncSession = Depends(get_db)):
    _require_enabled()
    ip = request.client.host if request.client else None
    try:
        token = await get_oidc_client().authorize_access_token(request)
    except OAuthError:
        security_logger.warning("oidc_rejected", extra={"ip": ip})
        return _fail("failed")
    except Exception:  # discovery/network problems must not leak a 500 page
        logger.exception("oidc callback error")
        return _fail("failed")

    claims = token.get("userinfo") or {}
    email = str(claims.get("email") or "").strip().lower()
    if not email or claims.get("email_verified") is not True:
        security_logger.warning("oidc_email_not_verified", extra={"ip": ip})
        return _fail("email_not_verified")

    result = await db.execute(select(User).where(func.lower(User.email) == email))
    user = result.scalar_one_or_none()
    if user is None:
        security_logger.warning("oidc_unknown_user", extra={"email": email, "ip": ip})
        return _fail("unknown_user")
    if not user.is_active:
        security_logger.warning("oidc_disabled", extra={"user_id": str(user.id), "ip": ip})
        return _fail("disabled")
    if user.is_guest:
        security_logger.warning("oidc_guest", extra={"user_id": str(user.id), "ip": ip})
        return _fail("guest")

    security_logger.info("oidc_login_success", extra={"user_id": str(user.id), "ip": ip})
    access_token = create_access_token(str(user.id))
    refresh_token = create_refresh_token(str(user.id), user.token_version)
    fragment = urlencode({"access_token": access_token, "refresh_token": refresh_token})
    response = RedirectResponse(f"{_app_origin()}/oidc/complete#{fragment}", status_code=303)
    _set_refresh_cookie(response, refresh_token)
    return response
