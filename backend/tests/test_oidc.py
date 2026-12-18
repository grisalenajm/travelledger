"""OIDC (Authentik) tests with a fake provider: no network, no real discovery.
The fake replaces routers.oidc.get_oidc_client, so state/nonce/JWKS validation
(Authlib's job) is out of scope; what is tested is OUR logic: matching by
verified email, never creating users, refusing inactive/guest accounts and
issuing the same tokens/cookie as the local login."""

from urllib.parse import parse_qs, urlparse

import pytest
from authlib.integrations.base_client.errors import OAuthError
from fastapi.responses import RedirectResponse
from pydantic import ValidationError
from sqlalchemy import func, select

from app.config import Settings
from app.core.security import hash_password
from app.models.user import User
from app.routers import oidc

CALLBACK = "/api/auth/oidc/callback"
REDIRECT_URI = "https://ledger.test/api/oidc/callback"


class FakeClient:
    def __init__(self, userinfo=None, error=None):
        self.userinfo = userinfo
        self.error = error

    async def authorize_redirect(self, request, redirect_uri):
        return RedirectResponse(f"https://auth.example/authorize?redirect_uri={redirect_uri}")

    async def authorize_access_token(self, request):
        if self.error:
            raise self.error
        return {"userinfo": self.userinfo}


@pytest.fixture()
def oidc_on(monkeypatch):
    monkeypatch.setattr(oidc.settings, "OIDC_ENABLED", True)
    monkeypatch.setattr(oidc.settings, "OIDC_REDIRECT_URI", REDIRECT_URI)

    def _use(**kwargs):
        monkeypatch.setattr(oidc, "get_oidc_client", lambda: FakeClient(**kwargs))

    return _use


@pytest.fixture()
def make_user(db):
    async def _make(email="jesus@example.com", **kwargs) -> User:
        user = User(email=email, name="Jesús", password_hash=hash_password("x" * 12), **kwargs)
        db.add(user)
        await db.commit()
        return user

    return _make


def _error(response):
    return parse_qs(urlparse(response.headers["location"]).query).get("oidc_error", [None])[0]


@pytest.mark.asyncio
async def test_config_disabled_by_default(client):
    assert (await client.get("/api/auth/oidc/config")).json() == {"enabled": False}


@pytest.mark.asyncio
async def test_routes_404_when_disabled(client):
    assert (await client.get("/api/auth/oidc/login")).status_code == 404
    assert (await client.get(CALLBACK)).status_code == 404


@pytest.mark.asyncio
async def test_config_enabled(client, oidc_on):
    assert (await client.get("/api/auth/oidc/config")).json() == {"enabled": True}


@pytest.mark.asyncio
async def test_login_redirects_to_provider_with_our_callback(client, oidc_on):
    oidc_on()
    r = await client.get("/api/auth/oidc/login")
    assert r.status_code == 307
    assert REDIRECT_URI in r.headers["location"]


@pytest.mark.asyncio
async def test_callback_issues_same_tokens_and_cookie_as_local_login(client, make_user, oidc_on):
    user = await make_user()
    oidc_on(userinfo={"email": "Jesus@Example.com", "email_verified": True})

    r = await client.get(CALLBACK)
    assert r.status_code == 303
    location = urlparse(r.headers["location"])
    assert f"{location.scheme}://{location.netloc}" == "https://ledger.test"
    assert location.path == "/oidc/complete"
    fragment = parse_qs(location.fragment)

    me = await client.get(
        "/api/users/me", headers={"Authorization": f"Bearer {fragment['access_token'][0]}"}
    )
    assert me.status_code == 200 and me.json()["id"] == str(user.id)
    cookie = r.headers["set-cookie"]
    assert "refresh_token=" in cookie and "HttpOnly" in cookie and "Path=/api" in cookie
    refreshed = await client.post(
        "/api/auth/refresh", json={"refresh_token": fragment["refresh_token"][0]}
    )
    assert refreshed.status_code == 200


@pytest.mark.asyncio
async def test_callback_unknown_email_does_not_create_user(client, db, oidc_on):
    oidc_on(userinfo={"email": "stranger@example.com", "email_verified": True})
    r = await client.get(CALLBACK)
    assert r.status_code == 303 and _error(r) == "unknown_user"
    assert (await db.execute(select(func.count(User.id)))).scalar_one() == 0
    assert "set-cookie" not in r.headers


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "claims",
    [
        {"email": "jesus@example.com", "email_verified": False},
        {"email": "jesus@example.com"},
        {"email_verified": True},
    ],
)
async def test_callback_requires_verified_email(client, make_user, oidc_on, claims):
    await make_user()
    oidc_on(userinfo=claims)
    r = await client.get(CALLBACK)
    assert _error(r) == "email_not_verified"
    assert "access_token" not in r.headers["location"] and "set-cookie" not in r.headers


@pytest.mark.asyncio
async def test_callback_rejects_inactive_user(client, make_user, oidc_on):
    await make_user(is_active=False)
    oidc_on(userinfo={"email": "jesus@example.com", "email_verified": True})
    r = await client.get(CALLBACK)
    assert _error(r) == "disabled" and "set-cookie" not in r.headers


@pytest.mark.asyncio
async def test_callback_rejects_guest(client, make_user, oidc_on):
    await make_user(is_guest=True)
    oidc_on(userinfo={"email": "jesus@example.com", "email_verified": True})
    r = await client.get(CALLBACK)
    assert _error(r) == "guest" and "set-cookie" not in r.headers


@pytest.mark.asyncio
async def test_callback_provider_error(client, oidc_on):
    oidc_on(error=OAuthError(error="access_denied"))
    assert _error(await client.get(CALLBACK)) == "failed"


@pytest.mark.asyncio
async def test_local_login_unaffected(client, oidc_on):
    await client.post(
        "/api/auth/register",
        json={"email": "a@ledger.dev", "name": "A", "password": "TestPass1!secret", "currency_base": "EUR"},
    )
    r = await client.post("/api/auth/login", json={"email": "a@ledger.dev", "password": "TestPass1!secret"})
    assert r.status_code == 200 and r.json()["access_token"]


def test_enabled_requires_its_settings():
    with pytest.raises(ValidationError, match="OIDC_CLIENT_ID"):
        Settings(
            _env_file=None,
            DATABASE_URL="postgresql+asyncpg://u:p@h/db",
            SECRET_KEY="x" * 40,
            OIDC_ENABLED=True,
            OIDC_DISCOVERY_URL="https://x",
            OIDC_REDIRECT_URI=REDIRECT_URI,
        )
