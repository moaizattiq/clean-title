import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  // The server reads the sample file from disk, so it has to be deployed with it.
  outputFileTracingIncludes: { "/imports": ["./public/samples/**"] },
};

export default nextConfig;
