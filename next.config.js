const path = require("path");
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(
  path.resolve(__dirname, "..", "backend"),
  process.env.NODE_ENV !== "production",
  console,
  true,
);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

if (
  process.env.APP_ENV === "production" &&
  process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")
) {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=31536000",
  });
}

const nextConfig = {
  poweredByHeader: false,
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

module.exports = nextConfig;
