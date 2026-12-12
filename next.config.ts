import type { NextConfig } from "next";

/**
 * Baseline security headers for every response. The site embeds nothing and
 * should never be embedded, so framing is denied outright (X-Frame-Options for
 * older browsers, CSP frame-ancestors for current ones).
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Fixture mode (DAWN_PATROL_USE_FIXTURES=1) reads sample data from disk at
  // request time, so ship fixtures/ with every server route.
  outputFileTracingIncludes: {
    "/*": ["./fixtures/**/*"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
