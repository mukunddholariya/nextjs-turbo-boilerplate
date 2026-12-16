import type { NextConfig } from "next";
import "@workspace/env/super-admin";

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
};

export default nextConfig;
