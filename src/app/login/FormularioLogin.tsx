"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alerta, Campo, estiloBotao } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

type Etapa = "senha" | "codigo";

/**
 * Login com e-mail e senha. Se a pessoa ativou a verificação em duas
 * etapas, pede em seguida o código de 6 dígitos do aplicativo.
 * O login acontece pelo navegador, direto com o Supabase, para que o
 * limite de tentativas valha por pessoa (endereço IP de quem acessa).
 */
export function FormularioLogin({ etapaInicial }: { etapaInicial: Etapa }) {
  const router = useRouter();
  const [etapa, setEtapa] = useState<Etapa>(etapaInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    const dados = new FormData(evento.currentTarget);
    const supabase = criarClienteNavegador();

    try {
      if (etapa === "senha") {
        const { error } = await supabase.auth.signInWithPassword({
          email: String(dados.get("email") ?? "").trim(),
          password: String(dados.get("senha") ?? ""),
        });
        if (error) {
          setErro(
            error.status === 429
              ? "Muitas tentativas. Aguarde alguns minutos e tente de novo."
              : "E-mail ou senha incorretos.",
          );
          return;
        }
        const { data: nivel } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (nivel?.nextLevel === "aal2" && nivel.currentLevel !== "aal2") {
          setEtapa("codigo");
          return;
        }
      } else {
        const codigo = String(dados.get("codigo") ?? "").replace(/\D/g, "");
        const { data: fatores } = await supabase.auth.mfa.listFactors();
        const fator = fatores?.totp.find((f) => f.status === "verified");
        if (!fator) {
          setErro("Não encontramos a verificação em duas etapas desta conta.");
          return;
        }
        const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fator.id, code: codigo });
        if (error) {
          setErro("Código incorreto ou vencido. Confira o aplicativo e tente de novo.");
          return;
        }
      }
      router.replace("/painel");
      router.refresh();
    } catch {
      setErro("Não foi possível conectar. Verifique a internet e tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  async function sair() {
    await criarClienteNavegador().auth.signOut();
    setEtapa("senha");
    router.refresh();
  }

  return (
    <form onSubmit={entrar} className="flex flex-col gap-5">
      {etapa === "senha" ? (
        <>
          <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required autoFocus />
          <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
        </>
      ) : (
        <>
          <p className="text-suave">
            Abra o aplicativo autenticador no celular e digite o código de 6 números do
            <strong> Gestor de Aluguéis</strong>.
          </p>
          <Campo
            rotulo="Código"
            name="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            autoFocus
            className="[&_input]:text-center [&_input]:text-2xl [&_input]:tracking-[0.4em]"
          />
        </>
      )}

      {erro && <Alerta tipo="erro">{erro}</Alerta>}

      <button type="submit" disabled={enviando} className={estiloBotao("primario", "w-full")}>
        {enviando ? "Entrando…" : etapa === "senha" ? "Entrar" : "Confirmar código"}
      </button>

      {etapa === "senha" ? (
        <p className="text-center text-suave">
          Ainda não tem conta?{" "}
          <Link href="/cadastro" className="font-bold text-marca underline">
            Criar conta
          </Link>
        </p>
      ) : (
        <button type="button" onClick={sair} className={estiloBotao("discreto", "w-full")}>
          Entrar com outra conta
        </button>
      )}
    </form>
  );
}
