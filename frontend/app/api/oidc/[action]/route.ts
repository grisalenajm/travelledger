import { NextRequest, NextResponse } from "next/server"

const API_INTERNAL_URL = process.env.API_INTERNAL_URL || "http://backend:8000"
const ACTIONS = new Set(["config", "login", "callback"])

/**
 * Pasarela hacia /api/auth/oidc/* del backend para el login con Authentik.
 * No usamos /api/proxy porque este sigue redirecciones en el servidor y aquí
 * el 302/303 tiene que llegar al navegador (hacia Authentik y de vuelta).
 * Las cookies (estado OIDC y refresh_token) se reenvían tal cual para que
 * queden en el mismo origen que la app; solo se reescribe el Path de la
 * cookie de estado a /api/oidc, que es la ruta que ve el navegador.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params
  if (!ACTIONS.has(action)) return new NextResponse(null, { status: 404 })

  const headers: Record<string, string> = {}
  const cookie = req.headers.get("cookie")
  if (cookie) headers["Cookie"] = cookie
  // Solo la ÚLTIMA entrada la añade el proxy propio (NPM); las anteriores las
  // puede inventar el cliente y permitirían esquivar el límite de intentos.
  const xff = req.headers.get("x-forwarded-for")
  const forwardedFor = xff ? xff.split(",").pop()!.trim() : undefined
  if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor

  const response = await fetch(
    `${API_INTERNAL_URL}/api/auth/oidc/${action}${req.nextUrl.search}`,
    { method: "GET", headers, redirect: "manual" },
  )

  const out = new Headers()
  const location = response.headers.get("location")
  if (location) out.set("Location", location)
  const contentType = response.headers.get("content-type")
  if (contentType) out.set("Content-Type", contentType)
  const setCookies: string[] =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : response.headers.get("set-cookie")
        ? [response.headers.get("set-cookie")!]
        : []
  setCookies.forEach((c) => out.append("set-cookie", c.replace(/Path=\/api\/auth\/oidc/gi, "Path=/api/oidc")))
  out.set("Cache-Control", "no-store")

  return new NextResponse(location ? null : await response.arrayBuffer(), {
    status: response.status,
    headers: out,
  })
}
