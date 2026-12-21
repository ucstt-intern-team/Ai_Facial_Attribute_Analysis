import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permit rotating ngrok free subdomains without editing this file each time.
  allowedDevOrigins: ["*.ngrok-free.dev"],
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
