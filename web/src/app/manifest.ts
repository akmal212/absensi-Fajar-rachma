import type { MetadataRoute } from "next";
import { getBranding } from "@/lib/repo/settings";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const b = await getBranding();
  return {
    name: `Absensi ${b.name}`,
    short_name: b.name,
    start_url: "/",
    display: "standalone",
    background_color: "#f3f7f5",
    theme_color: b.color,
    icons: [{ src: b.logo, sizes: "any", type: "image/png" }],
  };
}
