const path = require("path");
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(
  path.resolve(__dirname, "..", "backend"),
  process.env.NODE_ENV !== "production",
  console,
  true,
);

const nextConfig = {
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
};

module.exports = nextConfig;
