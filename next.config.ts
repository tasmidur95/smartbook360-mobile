import type { NextConfig } from "next";

/** "/mobile-v2" when served behind the web app's address (docker-compose.yml); empty for a standalone deployment. */
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH },
  // Self-contained server bundle for the Docker image.
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // The browser calls the API on this app's own origin and Next.js forwards it, so the httpOnly refresh cookie
  // (SameSite=Strict, Path=/api/v1/auth) is first-party. INTERNAL_API_URL is the API as seen from this server.
  async rewrites() {
    const target = (process.env.INTERNAL_API_URL ?? "http://localhost:5019").replace(/\/+$/, "");
    return [{ source: "/api/v1/:path*", destination: `${target}/api/v1/:path*`, basePath: false }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        ],
      },
      // The worker is registered with scope "/mobile-v2" (no trailing slash, so the start page itself is covered): the browser only allows
      // that when the worker file says so. The file itself must never be served from a stale cache.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: BASE_PATH || "/" }] },
    ];
  },
};

export default nextConfig;
