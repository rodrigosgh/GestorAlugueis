import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import "./globals.css";

// Lexend: fonte criada para facilitar a leitura (letras largas e espaçadas).
const fonteLeitura = Lexend({
  variable: "--font-leitura",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Gestor de Aluguéis", template: "%s · Gestor de Aluguéis" },
  description: "Imóveis, apartamentos, inquilinos e pagamentos de aluguel em um só lugar.",
  applicationName: "Gestor de Aluguéis",
  icons: { icon: "/icone-192.png", apple: "/icone-apple.png" },
  appleWebApp: { capable: true, title: "Aluguéis", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1d5fbf",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${fonteLeitura.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
