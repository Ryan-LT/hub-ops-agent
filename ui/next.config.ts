import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // nothing over the page during a demo
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
