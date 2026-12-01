import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  // Next dev blocks cross-origin dev-resource requests by default. When the
  // page is opened on 127.0.0.1 or the LAN IP instead of localhost, the HMR
  // websocket is refused and the client never hydrates — which leaves every
  // reveal-animated block at its SSR opacity:0, i.e. a blank-looking page.
  // Listing the common local origins keeps dev usable from any of them.
  allowedDevOrigins: ["localhost", "127.0.0.1", "192.168.0.120"],
};

export default nextConfig;
