import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Creativity Tecnologia",
    short_name: "Creativity",
    description: "Da infraestrutura à inteligência. Consultoria em TI para empresas.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#003d6c",
    lang: "pt-BR",
    icons: [{ src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
