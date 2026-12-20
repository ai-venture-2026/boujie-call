import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The x-powered-by header only tells strangers which framework this is.
  poweredByHeader: false,
  // One Vercel variable opens Send a Call on the server and drops the Coming soon marks in the browser.
  env: { NEXT_PUBLIC_CALLS_OPEN: process.env.SEND_A_CALL_ENABLED ?? "" },
  // The gifting page holds Send a Box and Send a Call, so it moved to /gifts (Alex, 2026-12-09). Old links keep working.
  // Basic protection for every page (SEO audit, 2026-12-09). No content security policy yet: it needs testing with Shopify checkout first.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [{ source: "/send-a-call", destination: "/gifts", permanent: true }];
  },
};

export default nextConfig;
