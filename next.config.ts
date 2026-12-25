import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The reactions routes check that a publication exists by reading the MDX files at request time.
  outputFileTracingIncludes: {
    "/api/**/*": ["./src/content/**/*"],
  },
};

export default nextConfig;
