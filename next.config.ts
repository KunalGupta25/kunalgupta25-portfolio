import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/home", destination: "/", permanent: true },
      { source: "/login", destination: "/admin", permanent: false },
      { source: "/admin/login", destination: "/admin", permanent: false },
    ];
  },
  async headers() {
    const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };
    return [
      { source: "/admin/:path*", headers: [noindex] },
      { source: "/invoice/:path*", headers: [noindex] },
      { source: "/oauth/:path*", headers: [noindex] },
      { source: "/mcp", headers: [noindex] },
      { source: "/api/:path*", headers: [noindex] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
