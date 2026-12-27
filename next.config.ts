import type { NextConfig } from "next";
import { SUPABASE_URL } from "./src/lib/supabase/config";

const isDev = process.env.NODE_ENV === "development";

// Content Security Policy: aceita só recursos do próprio domínio. Bloqueia
// plugins, iframes de terceiros e envio de formulários para fora.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  // O único destino externo permitido é o Supabase (login e banco).
  `connect-src 'self' ${SUPABASE_URL}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Força HTTPS por 2 anos, incluindo subdomínios.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Impede que o site seja embutido em iframes (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Impede o navegador de "adivinhar" o tipo de um arquivo.
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Desativa APIs do navegador que o sistema não usa.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Sistema privado: não deve aparecer em buscadores.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  // Não revela a tecnologia usada no cabeçalho "X-Powered-By".
  poweredByHeader: false,
  // Cache Components fica desligado de propósito: todas as telas mostram
  // dados financeiros e pessoais de quem está logado. Esses dados precisam
  // estar sempre atualizados e não devem ficar guardados em cache.
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
