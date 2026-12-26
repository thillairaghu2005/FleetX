import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FleetX Driver Companion",
    short_name: "FleetX Driver",
    description:
      "Mobile-first Progressive Web App for FleetX drivers: trip workflow, navigation, proof of delivery, and incident reporting.",
    start_url: "/driver/dashboard",
    display: "standalone",
    background_color: "#F8F9FB",
    theme_color: "#172B4D",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
