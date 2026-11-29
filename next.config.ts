import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The sound-desk player and the critique recorder are plain files in public/player/ and public/critique/.
  async redirects() {
    return [
      { source: "/player", destination: "/player/index.html", permanent: false },
      { source: "/critique", destination: "/critique/index.html", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
