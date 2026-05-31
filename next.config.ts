import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module; keep it external so the bundler
  // doesn't try to bundle its native binding into server output.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
