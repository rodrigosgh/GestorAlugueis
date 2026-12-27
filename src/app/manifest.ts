import type { MetadataRoute } from "next";

/** Permite "instalar" o sistema na tela inicial do celular. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gestor de Aluguéis",
    short_name: "Aluguéis",
    description: "Imóveis, inquilinos e pagamentos de aluguel.",
    start_url: "/painel",
    display: "standalone",
    background_color: "#f6f7f9",
    theme_color: "#1d5fbf",
    lang: "pt-BR",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
