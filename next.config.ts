import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module: keep it out of the bundle.
  serverExternalPackages: ["better-sqlite3"],
  // The metric queries are read from db/queries/*.sql at runtime.
  outputFileTracingIncludes: { "/": ["./db/queries/**/*.sql"] },
};

export default nextConfig;
