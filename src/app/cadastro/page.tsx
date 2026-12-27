import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TelaEntrada } from "@/components/TelaEntrada";
import { obterUsuario } from "@/lib/auth";
import { FormularioCadastro } from "./FormularioCadastro";

export const metadata: Metadata = { title: "Criar conta" };

export default async function PaginaCadastro() {
  if (await obterUsuario()) redirect("/login");
  return (
    <TelaEntrada titulo="Criar conta">
      <FormularioCadastro />
    </TelaEntrada>
  );
}
