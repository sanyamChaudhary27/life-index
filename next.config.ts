import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "@libsql/client"],
  // The demographic model lives in public/ and is read by server code at
  // request time. Trace it into the functions that need it so hosted builds
  // (where public/ is not automatically inside the server bundle) work.
  outputFileTracingIncludes: {
    "/": ["./public/model/v1/**/*"],
    "/methodology": ["./public/model/v1/**/*"],
    "/app": ["./public/model/v1/**/*"],
    "/app/**": ["./public/model/v1/**/*"],
    "/api/**": ["./public/model/v1/**/*"],
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/model/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
};

export default nextConfig;
