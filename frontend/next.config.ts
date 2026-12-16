import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "utmost-purchase-aviation.ngrok-free.dev",
  ],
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
