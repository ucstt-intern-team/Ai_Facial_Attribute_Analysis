import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "snowshoe-spirits-pedometer.ngrok-free.dev",
    "utmost-purchase-aviation.ngrok-free.dev",
    "flint-debtless-stinger.ngrok-free.dev",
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
