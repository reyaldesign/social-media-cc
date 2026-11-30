import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // small Docker image
  experimental: {
    // Keep pages the user has just visited or that were prefetched, so switching tabs and coming back is instant.
    // Saving anything (a server action that revalidates) clears this, so edits show at once.
    staleTimes: { dynamic: 60, static: 60 },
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
