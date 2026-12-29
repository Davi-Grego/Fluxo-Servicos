import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fluxo Serviços", short_name: "Fluxo", start_url: "/", display: "standalone",
    background_color: "#f7f8fc", theme_color: "#314c53",
    icons: [192,512].map(size => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
  };
}
