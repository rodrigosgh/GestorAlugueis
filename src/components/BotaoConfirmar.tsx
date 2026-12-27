"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { EstadoAcao } from "@/lib/acoes";
import { Alerta, Botao } from "./ui";

/**
 * Botão para ações importantes (excluir, encerrar, arquivar). Pede uma
 * confirmação na própria tela, sem janelas do navegador, e mostra o
 * resultado logo abaixo.
 */
export function BotaoConfirmar({
  acao,
  children,
  pergunta,
  textoConfirmar = "Sim, confirmar",
  variante = "secundario",
  varianteConfirmar = "perigo",
  className,
}: {
  acao: () => Promise<EstadoAcao | void>;
  children: ReactNode;
  pergunta: ReactNode;
  textoConfirmar?: string;
  variante?: "primario" | "secundario" | "perigo" | "sucesso" | "discreto";
  varianteConfirmar?: "primario" | "perigo" | "sucesso";
  className?: string;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [estado, setEstado] = useState<EstadoAcao>(null);
  const [pendente, iniciar] = useTransition();

  function executar() {
    iniciar(async () => {
      const resultado = await acao();
      setEstado(resultado ?? null);
      setConfirmando(false);
    });
  }

  return (
    <div className={className}>
      {confirmando ? (
        <div className="flex flex-col gap-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
          <p className="font-bold text-amber-950">{pergunta}</p>
          <div className="flex flex-wrap gap-2">
            <Botao variante={varianteConfirmar} onClick={executar} disabled={pendente}>
              {pendente ? "Aguarde…" : textoConfirmar}
            </Botao>
            <Botao variante="secundario" onClick={() => setConfirmando(false)} disabled={pendente}>
              Cancelar
            </Botao>
          </div>
        </div>
      ) : (
        <Botao variante={variante} onClick={() => setConfirmando(true)}>
          {children}
        </Botao>
      )}
      {estado && !estado.ok && estado.erro && (
        <Alerta tipo="erro" className="mt-3">
          {estado.erro}
        </Alerta>
      )}
    </div>
  );
}
