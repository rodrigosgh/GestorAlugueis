import type { Metadata } from "next";
import { Clock, Lock } from "lucide-react";
import { redirect } from "next/navigation";
import { TelaEntrada } from "@/components/TelaEntrada";
import { Alerta, estiloBotao } from "@/components/ui";
import { obterUsuario } from "@/lib/auth";
import { sair } from "../acoes-sessao";

export const metadata: Metadata = { title: "Aguardando aprovação" };

export default async function PaginaAguardando() {
  const usuario = await obterUsuario();
  if (!usuario) redirect("/login");
  if (usuario.precisa2fa) redirect("/login");
  if (usuario.situacao === "ativo") redirect("/painel");

  const bloqueado = usuario.situacao === "bloqueado";

  return (
    <TelaEntrada titulo={bloqueado ? "Acesso suspenso" : "Conta criada!"}>
      <div className="flex flex-col gap-5">
        {bloqueado ? (
          <Alerta tipo="erro" titulo="Sua conta está bloqueada">
            Fale com o administrador do sistema para reativar o acesso.
          </Alerta>
        ) : (
          <Alerta tipo="info" titulo="Aguardando aprovação">
            Olá, {usuario.nome}! Sua conta foi criada e será liberada pelo administrador.
            Assim que for aprovada, é só entrar de novo.
          </Alerta>
        )}
        <p className="flex items-center gap-2 text-suave">
          {bloqueado ? <Lock aria-hidden className="size-5" /> : <Clock aria-hidden className="size-5" />}
          Conta: {usuario.email}
        </p>
        <form action={sair}>
          <button type="submit" className={estiloBotao("secundario", "w-full")}>
            Sair
          </button>
        </form>
      </div>
    </TelaEntrada>
  );
}
