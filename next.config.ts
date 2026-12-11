import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The dev-only "N" badge sits on top of the phone menu button in the header; errors still show without it.
  devIndicators: false,
  partialPrefetching: true,
  // The employer page used to live at /post-job; old links and bookmarks still land on it.
  redirects() {
    return [{ source: "/post-job", destination: "/employers", permanent: true }];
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
