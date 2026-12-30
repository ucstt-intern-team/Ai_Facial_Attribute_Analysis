import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SSRS · Smart Student Registration System",
    short_name: "SSRS",
    description: "Student registration and university services.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#071425",
    theme_color: "#10243a",
    icons: [
      { src: "/ssrs-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/ssrs-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
