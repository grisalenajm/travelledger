/** @type {import('next').NextConfig} */
// Cabeceras de seguridad (L-S4). La CSP va en modo informe: se observa en la
// consola del navegador antes de pasarla a bloqueo.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://flagcdn.com https://www.gstatic.com",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ")

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=()" },
  { key: "Content-Security-Policy-Report-Only", value: CSP },
]

const config = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  // Scan pages use force-dynamic — no prerender needed
  webpack(webpackConfig) {
    // Allow importing PNGs from leaflet's node_modules (marker icons)
    webpackConfig.module.rules.push({
      test: /\.(png|jpg|jpeg|gif)$/i,
      include: /node_modules[\\/]leaflet/,
      type: "asset/resource",
    })
    return webpackConfig
  },
}

export default config
