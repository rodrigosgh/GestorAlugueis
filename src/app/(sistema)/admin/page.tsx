import type { Metadata } from "next";
import Link from "next/link";
import { Ban, CheckCircle2, ChevronRight, ShieldCheck } from "lucide-react";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { Alerta, CabecalhoPagina, Cartao, juntar } from "@/components/ui";
import { exigirMaster } from "@/lib/auth";
import { resumoDosDonos } from "@/lib/dados/admin";
import { formatarData, formatarMoeda } from "@/lib/formatar";
import { definirSituacao } from "./acoes";

export const metadata: Metadata = { title: "Administração" };

const SELO = {
  pendente: "bg-amber-100 text-amber-900",
  ativo: "bg-green-100 text-green-900",
  bloqueado: "bg-red-100 text-red-900",
} as const;

const ROTULO = { pendente: "Aguardando aprovação", ativo: "Ativo", bloqueado: "Bloqueado" } as const;

export default async function PaginaAdmin() {
  const master = await exigirMaster();
  const donos = await resumoDosDonos();
  const pendentes = donos.filter((d) => d.situacao === "pendente");
  const totais = donos.reduce((s, d) => ({ imoveis: s.imoveis + d.imoveis, unidades: s.unidades + d.unidades, recebido: s.recebido + d.recebidoMes }),
    { imoveis: 0, unidades: 0, recebido: 0 });

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Administração" descricao="Visão geral de todos os donos (somente leitura)." />

      <div className="grid gap-3 sm:grid-cols-4">
        <Cartao><p className="text-suave">Donos</p><p className="text-3xl font-bold">{donos.length}</p></Cartao>
        <Cartao><p className="text-suave">Imóveis</p><p className="text-3xl font-bold">{totais.imoveis}</p></Cartao>
        <Cartao><p className="text-suave">Unidades</p><p className="text-3xl font-bold">{totais.unidades}</p></Cartao>
        <Cartao><p className="text-suave">Recebido no mês</p><p className="text-2xl font-bold">{formatarMoeda(totais.recebido)}</p></Cartao>
      </div>

      {pendentes.length > 0 && (
        <Alerta tipo="atencao" titulo={`${pendentes.length} conta(s) aguardando aprovação`}>
          Confira se você conhece a pessoa antes de liberar o acesso.
        </Alerta>
      )}

      <ul className="flex flex-col gap-3">
        {donos.map((d) => (
          <li key={d.id}>
            <Cartao className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-lg font-bold">
                    {d.nome}
                    {d.master && <span className="inline-flex items-center gap-1 rounded-full bg-marca-clara px-2 py-0.5 text-sm text-marca"><ShieldCheck aria-hidden className="size-4" /> Master</span>}
                    <span className={juntar("rounded-full px-2 py-0.5 text-sm", SELO[d.situacao])}>{ROTULO[d.situacao]}</span>
                  </p>
                  <p className="break-all text-suave">{d.email} · desde {formatarData(d.criadoEm)}</p>
                </div>
                <Link href={`/admin/donos/${d.id}`} className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 font-bold text-marca hover:bg-marca-clara">
                  Ver dados <ChevronRight aria-hidden className="size-5" />
                </Link>
              </div>
              <p className="text-suave">
                {d.imoveis} imóveis · {d.ocupadas}/{d.unidades} unidades alugadas · {d.inquilinos} inquilinos ·
                recebido no mês {formatarMoeda(d.recebidoMes)} de {formatarMoeda(d.previstoMes)}
                {d.atrasados > 0 && <strong className="text-red-800"> · {d.atrasados} atrasado(s)</strong>}
              </p>
              {d.id !== master.id && (
                <div className="flex flex-wrap gap-2">
                  {d.situacao !== "ativo" && (
                    <BotaoConfirmar acao={definirSituacao.bind(null, d.id, "ativo")} variante="sucesso" varianteConfirmar="sucesso"
                      pergunta={`Liberar o acesso de ${d.nome} (${d.email})?`} textoConfirmar="Sim, liberar">
                      <CheckCircle2 aria-hidden className="size-5" /> {d.situacao === "pendente" ? "Aprovar" : "Reativar"}
                    </BotaoConfirmar>
                  )}
                  {d.situacao !== "bloqueado" && (
                    <BotaoConfirmar acao={definirSituacao.bind(null, d.id, "bloqueado")} variante="discreto"
                      pergunta={`Bloquear ${d.nome}? A pessoa perde o acesso na hora (os dados ficam guardados).`} textoConfirmar="Sim, bloquear">
                      <Ban aria-hidden className="size-5" /> Bloquear
                    </BotaoConfirmar>
                  )}
                </div>
              )}
            </Cartao>
          </li>
        ))}
      </ul>
    </div>
  );
}
