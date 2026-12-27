import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  // The server reads the sample file from disk, so it has to be deployed with it.
  outputFileTracingIncludes: { "/*": ["./public/samples/**"] },
  // Our own limit is 1 MB. This leaves room to answer a bigger file with a clear message.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  headers: () => [{
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "X-Frame-Options", value: "DENY" },
    ],
  }],
};

export default nextConfig;
