import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin Turbopack's workspace root to this project. Without it, Next picks
  // a parent package-lock.json and emits a warning on every build.
  turbopack: {
    root: path.resolve(__dirname),
  },

  images: {
    // 90 for the pencil drawings, whose fine hatching smears at the default 75.
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "assets.shashankdhiman.in",
        port: "",
        pathname: "/**",
        search: "",
      },
      // Drawings and illustrations carry a version (see artUrl in src/lib/assets.ts).
      {
        protocol: "https",
        hostname: "assets.shashankdhiman.in",
        port: "",
        pathname: "/**",
        search: "?v=4",
      },
      {
        protocol: "https",
        hostname: "shashankdhiman.in",
        port: "",
        pathname: "/**",
      },
    ],
  },

  // Retired routes: /now and /play were cut, /blog and /log became /writing.
  async redirects() {
    return [
      { source: "/now", destination: "/about", permanent: true },
      { source: "/blog", destination: "/writing", permanent: true },
      { source: "/log", destination: "/writing", permanent: true },
      { source: "/play", destination: "/", permanent: true },
      // The 3D world is static files in public/world; its page loads its files relative to /world/.
      { source: "/world", destination: "/world/index.html", permanent: false },
    ];
  },
};

export default nextConfig;
