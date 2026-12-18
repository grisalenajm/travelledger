"use client"

import { useEffect } from "react"
import { signIn } from "next-auth/react"

/**
 * Destino del login con Authentik: el backend redirige aquí con los tokens en
 * el FRAGMENTO de la URL (no viaja a ningún servidor). Se borra el fragmento
 * del historial y se crea la sesión de NextAuth con los tokens ya emitidos,
 * por el mismo camino que usa el login normal (authorize() en lib/auth.ts).
 * La cookie refresh_token ya la dejó el callback.
 */
export default function OidcCompletePage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const accessToken = params.get("access_token")
    const refreshToken = params.get("refresh_token")
    window.history.replaceState(null, "", "/oidc/complete")

    if (!accessToken || !refreshToken) {
      window.location.replace("/login?oidc_error=failed")
      return
    }
    signIn("credentials", { redirect: false, accessToken, refreshToken }).then((result) => {
      // Recarga completa: el middleware decide si toca /set-password.
      window.location.replace(result?.error ? "/login?oidc_error=failed" : "/")
    })
  }, [])

  return null
}
