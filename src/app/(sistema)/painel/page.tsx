import type { Metadata } from "next";
import { CabecalhoPagina } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";

export const metadata: Metadata = { title: "Início" };

export default async function Painel() {
  const usuario = await exigirUsuario();
  return <CabecalhoPagina titulo={`Olá, ${usuario.nome.split(" ")[0]}!`} descricao="Resumo do mês" />;
}
