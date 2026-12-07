import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the repository tree limited to files this project actually ships.
  agentRules: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "a.espncdn.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
    ],
  },
};

export default nextConfig;
