import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // AVIF first (about a third smaller than WebP), WebP for browsers without AVIF.
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    // Ship the (small, ~12 KB compressed) stylesheet inside the HTML. First-time visitors on
    // 3G/4G skip a render-blocking round trip, so the page paints sooner.
    inlineCss: true,
  },
};

export default nextConfig;
