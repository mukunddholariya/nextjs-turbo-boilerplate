import type { NextConfig } from "next";
import "@workspace/env/agency";

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
};

export default nextConfig;
