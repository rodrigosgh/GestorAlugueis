"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, ChevronRight, MessageCircle, Undo2 } from "lucide-react";
import { desfazerPagamento, receberTudo, registrarPagamento } from "@/app/(sistema)/pagamentos/acoes";
import type { EstadoAcao } from "@/lib/acoes";
import type { Situacao } from "@/lib/cobranca";
import { Formulario } from "./Formulario";
import { SeloSituacao } from "./SeloSituacao";
import { Alerta, Campo, CampoMoeda, CampoSelecao, Interruptor, juntar } from "./ui";

export interface DadosLinha {
  id: string;
  titulo: string;
  subtitulo: string;
  situacao: Situacao;
  detalheSituacao?: string;
  valorTexto: string;
  emAberto: number;
  emAbertoTexto: string;
  vencimentoTexto: string;
  pagamentoTexto?: string;
  linkWhatsapp: string | null;
  hoje: string;
  temEncargos: boolean;
}

const BORDA: Record<Situacao, string> = {
  pago: "border-l-green-600",
  parcial: "border-l-orange-500",
  atrasado: "border-l-red-600",
  vence_hoje: "border-l-amber-500",
  a_vencer: "border-l-blue-400",
  dispensado: "border-l-gray-400",
};

/** Uma cobrança na lista, com o botão grande de "Recebi". */
export function LinhaPagamento({ dados }: { dados: DadosLinha }) {
  const [pendente, iniciar] = useTransition();
  const [estado, setEstado] = useState<EstadoAcao>(null);
  const [detalhes, setDetalhes] = useState(false);
  const aberto = dados.emAberto > 0;

  function executar(acao: () => Promise<EstadoAcao>) {
    iniciar(async () => setEstado(await acao()));
  }

  return (
    <li className={juntar("rounded-2xl border border-borda border-l-8 bg-cartao p-4 shadow-sm", BORDA[dados.situacao])}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-bold">{dados.titulo}</p>
          <p className="text-suave">{dados.subtitulo}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold">{aberto ? dados.emAbertoTexto : dados.valorTexto}</p>
          <p className="text-sm text-suave">{dados.vencimentoTexto}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SeloSituacao situacao={dados.situacao} detalhe={dados.detalheSituacao} />
        {dados.pagamentoTexto && <span className="text-suave">{dados.pagamentoTexto}</span>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {aberto && (
          <button
            type="button"
            disabled={pendente}
            onClick={() => executar(() => receberTudo(dados.id))}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-green-700 px-5 text-base font-bold text-white hover:bg-green-800 disabled:opacity-60"
          >
            <Check aria-hidden className="size-6" />
            {pendente ? "Registrando…" : "Recebi tudo hoje"}
          </button>
        )}
        {aberto && (
          <button type="button" onClick={() => setDetalhes((v) => !v)} aria-expanded={detalhes}
            className="inline-flex min-h-12 items-center rounded-xl border-2 border-borda px-4 font-bold hover:border-marca">
            Outro valor ou data
          </button>
        )}
        {aberto && dados.linkWhatsapp && dados.situacao !== "parcial" && (
          <a href={dados.linkWhatsapp} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-green-700 px-4 font-bold text-green-800 hover:bg-green-50">
            <MessageCircle aria-hidden className="size-5" /> Cobrar
          </a>
        )}
        {(dados.situacao === "pago" || dados.situacao === "parcial") && (
          <button type="button" disabled={pendente} onClick={() => executar(() => desfazerPagamento(dados.id))}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl px-4 font-bold text-suave hover:bg-fundo">
            <Undo2 aria-hidden className="size-5" /> Desfazer
          </button>
        )}
        <Link href={`/pagamentos/${dados.id}`}
          className="ml-auto inline-flex min-h-12 items-center gap-1 rounded-xl px-3 font-bold text-marca hover:bg-marca-clara">
          Detalhes <ChevronRight aria-hidden className="size-5" />
        </Link>
      </div>

      {detalhes && aberto && (
        <div className="mt-4 rounded-xl bg-fundo p-4">
          <Formulario acao={registrarPagamento.bind(null, dados.id)} textoBotao="Registrar recebimento" variante="sucesso">
            <div className="grid gap-4 sm:grid-cols-3">
              <CampoMoeda rotulo="Valor recebido" name="valor" required defaultValue={dados.emAberto} />
              <Campo rotulo="Data" name="pago_em" type="date" required defaultValue={dados.hoje} max={dados.hoje} />
              <CampoSelecao rotulo="Forma" name="forma" defaultValue="pix">
                <option value="pix">Pix</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="transferencia">Transferência</option>
                <option value="boleto">Boleto</option>
                <option value="cartao">Cartão</option>
                <option value="outro">Outro</option>
              </CampoSelecao>
            </div>
            {dados.temEncargos && (
              <Interruptor name="perdoar" rotulo="Não cobrar multa e juros"
                dica="Marque se combinou com o inquilino de perdoar os encargos." />
            )}
          </Formulario>
        </div>
      )}

      {estado && (
        <Alerta tipo={estado.ok ? "sucesso" : "erro"} className="mt-3">
          {estado.ok ? estado.mensagem : estado.erro}
        </Alerta>
      )}
    </li>
  );
}
