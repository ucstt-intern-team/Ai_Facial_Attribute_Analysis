import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/tasks",
        destination: "/notifications",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
