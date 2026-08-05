import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/os",
  async redirects() {
    return [
      {
        source: "/",
        destination: "/os",
        basePath: false, // target the true bare root, not /os/ (basePath is auto-prepended otherwise)
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
