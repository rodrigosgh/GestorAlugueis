"use client";

import { useState, type FormEvent } from "react";
import { Alerta, Campo, estiloBotao } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

export function TrocarSenha() {
  const [estado, setEstado] = useState<{ ok: boolean; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function trocar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const dados = new FormData(formulario);
    const senha = String(dados.get("senha") ?? "");
    setEstado(null);
    if (senha.length < 10 || !/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) {
      return setEstado({ ok: false, texto: "A senha precisa ter pelo menos 10 caracteres, com letras e números." });
    }
    if (senha !== dados.get("confirmacao")) {
      return setEstado({ ok: false, texto: "As duas senhas não são iguais." });
    }
    setEnviando(true);
    const { error } = await criarClienteNavegador().auth.updateUser({ password: senha });
    setEnviando(false);
    if (error) {
      return setEstado({
        ok: false,
        texto:
          error.code === "reauthentication_needed" || error.code === "reauthentication_not_valid"
            ? "Por segurança, saia e entre de novo no sistema antes de trocar a senha."
            : error.code === "same_password"
              ? "A nova senha precisa ser diferente da atual."
              : "Não foi possível trocar a senha. Tente novamente.",
      });
    }
    formulario.reset();
    setEstado({ ok: true, texto: "Senha alterada com sucesso." });
  }

  return (
    <form onSubmit={trocar} className="flex flex-col gap-5">
      <Campo rotulo="Nova senha" name="senha" type="password" autoComplete="new-password" required
        dica="Pelo menos 10 caracteres, com letras e números." />
      <Campo rotulo="Repita a nova senha" name="confirmacao" type="password" autoComplete="new-password" required />
      {estado && <Alerta tipo={estado.ok ? "sucesso" : "erro"}>{estado.texto}</Alerta>}
      <button type="submit" disabled={enviando} className={estiloBotao("primario", "w-fit")}>
        {enviando ? "Salvando…" : "Trocar senha"}
      </button>
    </form>
  );
}
