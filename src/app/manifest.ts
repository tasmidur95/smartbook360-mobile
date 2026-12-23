import type { MetadataRoute } from "next";
import { BASE_PATH, withBase } from "@/core/config/base-path";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: withBase("/"),
    name: "SmartBook360",
    short_name: "SmartBook360",
    description: "Sales, stock and dues — in one simple app.",
    // No trailing slash: "/mobile-v2/" would redirect and fall outside the scope.
    start_url: BASE_PATH || "/",
    scope: BASE_PATH || "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    lang: "bn",
    categories: ["business", "finance", "productivity"],
    prefer_related_applications: false,
    background_color: "#f8fafc",
    theme_color: "#f8fafc",
    icons: [
      { src: withBase("/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBase("/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: withBase("/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
