"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alerta, Campo, estiloBotao } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

const SENHA_MINIMA = 10;

/** Cadastro de um novo dono. A conta fica aguardando aprovação da conta master. */
export function FormularioCadastro() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function cadastrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    const dados = new FormData(evento.currentTarget);
    const nome = String(dados.get("nome") ?? "").trim();
    const email = String(dados.get("email") ?? "").trim();
    const senha = String(dados.get("senha") ?? "");

    if (nome.length < 2) return setErro("Informe seu nome.");
    if (senha.length < SENHA_MINIMA || !/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) {
      return setErro(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres, com letras e números.`);
    }
    if (senha !== dados.get("confirmacao")) return setErro("As duas senhas não são iguais.");

    setEnviando(true);
    try {
      const { error } = await criarClienteNavegador().auth.signUp({
        email,
        password: senha,
        options: { data: { nome: nome.slice(0, 80) } },
      });
      if (error) {
        setErro(
          error.status === 429
            ? "Muitas tentativas. Aguarde alguns minutos e tente de novo."
            : error.code === "weak_password"
              ? "Senha fraca. Use pelo menos 10 caracteres, com letras e números."
              : "Não foi possível criar a conta. Confira o e-mail ou tente outro.",
        );
        return;
      }
      router.replace("/aguardando");
      router.refresh();
    } catch {
      setErro("Não foi possível conectar. Verifique a internet e tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={cadastrar} className="flex flex-col gap-5">
      <Campo rotulo="Seu nome" name="nome" autoComplete="name" required maxLength={80} autoFocus />
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo
        rotulo="Senha"
        name="senha"
        type="password"
        autoComplete="new-password"
        required
        minLength={SENHA_MINIMA}
        dica="Pelo menos 10 caracteres, com letras e números."
      />
      <Campo
        rotulo="Repita a senha"
        name="confirmacao"
        type="password"
        autoComplete="new-password"
        required
      />

      {erro && <Alerta tipo="erro">{erro}</Alerta>}

      <button type="submit" disabled={enviando} className={estiloBotao("primario", "w-full")}>
        {enviando ? "Criando conta…" : "Criar conta"}
      </button>
      <p className="text-center text-suave">
        Já tem conta?{" "}
        <Link href="/login" className="font-bold text-marca underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
