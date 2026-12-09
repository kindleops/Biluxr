import type { NextConfig } from "next";

const supabaseOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
      : "";
  } catch {
    return "";
  }
})();

/**
 * Content-Security-Policy. Inline scripts are needed by Next's runtime and the
 * pre-paint `js` class script; `unsafe-eval` only in development (HMR).
 * Everything else — frames, objects, foreign forms, foreign connections — is
 * refused.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin} ${supabaseOrigin.replace("https://", "wss://")}` : ""}`,
  "media-src 'self'",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: false,
  devIndicators: false,
  // The research library is read from disk at request time (src/lib/research).
  outputFileTracingIncludes: { "/**": ["./research/*.json"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Private codes and serials travel in these addresses: never pass them on.
      // A later match overrides the same key from the rule above.
      {
        source: "/invitation/:code*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      { source: "/verify", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/apply", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      {
        source: "/geo/:file*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
};

export default nextConfig;
