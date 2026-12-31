import type { MetadataRoute } from "next";
import { getBranding } from "@/lib/repo/settings";
import { namaApp } from "@/lib/ui";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const b = await getBranding();
  return {
    id: "/",
    name: namaApp(b.name),
    short_name: b.name,
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f3f7f5",
    theme_color: b.color,
    icons: [
      { src: b.logo, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: b.logo, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: b.logo, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
