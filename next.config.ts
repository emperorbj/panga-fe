import type { NextConfig } from "next"

const apiUrl = process.env.PANGA_API_URL
if (!apiUrl) {
  throw new Error("PANGA_API_URL is missing. Copy .env.example to .env.local")
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The browser only talks to this website, so the API needs no CORS.
  async rewrites() {
    return [{ source: "/api/panga/:path*", destination: `${apiUrl}/:path*` }]
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ]
  },
}

export default nextConfig
