import type { MetadataRoute } from "next";

// Static so the iOS build (output: export) can include it.
export const dynamic = "force-static";

// Lets phones install Vinyl Cabinet to the home screen as a full-screen app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vinyl Cabinet",
    short_name: "Vinyl Cabinet",
    description: "A vinyl collection registry: photograph a cover, match the pressing on Discogs, file it away.",
    start_url: "/app",
    display: "standalone",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
