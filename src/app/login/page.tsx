import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TelaEntrada } from "@/components/TelaEntrada";
import { obterUsuario } from "@/lib/auth";
import { FormularioLogin } from "./FormularioLogin";

export const metadata: Metadata = { title: "Entrar" };

export default async function PaginaLogin() {
  const usuario = await obterUsuario();
  if (usuario && !usuario.precisa2fa) {
    redirect(usuario.situacao === "ativo" ? "/painel" : "/aguardando");
  }

  return (
    <TelaEntrada titulo={usuario?.precisa2fa ? "Código de verificação" : "Entrar"}>
      <FormularioLogin etapaInicial={usuario?.precisa2fa ? "codigo" : "senha"} />
    </TelaEntrada>
  );
}
