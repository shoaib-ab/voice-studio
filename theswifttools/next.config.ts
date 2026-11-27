import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const backendUrl = process.env.FASTAPI_BACKEND_URL || "http://127.0.0.1:8000";
    return [
      {
        source: "/api/pdf/:path*",
        destination: `${backendUrl}/api/pdf/:path*`,
      },
    ];
  },
};

export default nextConfig;
