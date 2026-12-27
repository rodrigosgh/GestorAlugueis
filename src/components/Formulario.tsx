"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoAcao } from "@/lib/acoes";
import { Alerta, estiloBotao } from "./ui";

type Acao = (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;

/**
 * Formulário ligado a uma Server Action. Mostra o erro ou a mensagem de
 * sucesso logo acima do botão e desativa o botão enquanto salva.
 */
export function Formulario({
  acao,
  children,
  textoBotao = "Salvar",
  textoSalvando = "Salvando…",
  variante = "primario",
  limparAoSalvar = false,
  className,
  rodape,
}: {
  acao: Acao;
  children: ReactNode;
  textoBotao?: string;
  textoSalvando?: string;
  variante?: "primario" | "sucesso" | "perigo" | "secundario";
  limparAoSalvar?: boolean;
  className?: string;
  rodape?: ReactNode;
}) {
  const [estado, executar] = useActionState(acao, null);
  const formulario = useRef<HTMLFormElement>(null);
  const aviso = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!estado) return;
    if (estado.ok && limparAoSalvar) formulario.current?.reset();
    aviso.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [estado, limparAoSalvar]);

  return (
    <form ref={formulario} action={executar} className={className ?? "flex flex-col gap-5"}>
      {children}
      <div ref={aviso} aria-live="polite">
        {estado?.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
        {estado?.ok && estado.mensagem && <Alerta tipo="sucesso">{estado.mensagem}</Alerta>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <BotaoEnviar texto={textoBotao} textoSalvando={textoSalvando} variante={variante} />
        {rodape}
      </div>
    </form>
  );
}

export function BotaoEnviar({
  texto,
  textoSalvando = "Salvando…",
  variante = "primario",
  className,
}: {
  texto: ReactNode;
  textoSalvando?: string;
  variante?: "primario" | "sucesso" | "perigo" | "secundario";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={estiloBotao(variante, className)}>
      {pending ? textoSalvando : texto}
    </button>
  );
}
