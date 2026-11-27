import type { NextConfig } from "next";
import path from "node:path";

// Browser -> Next.js -> API: the browser only talks to this origin, so the
// session cookie stays first-party and no CORS is needed.
const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:4100";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() {
    return {
      // The landing page is a static HTML file built with the design kit.
      beforeFiles: [{ source: "/", destination: "/index.html" }],
      afterFiles: [{ source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` }],
      fallback: [],
    };
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
