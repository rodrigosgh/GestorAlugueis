import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { GraficoMensal } from "@/components/GraficoMensal";
import { CabecalhoPagina, Cartao, estiloBotao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { cobrancasDoAno, totaisPorImovel, totaisPorMes } from "@/lib/dados/relatorios";
import { hoje } from "@/lib/datas";
import { formatarMoeda, nomeDoMes } from "@/lib/formatar";

export const metadata: Metadata = { title: "Relatórios" };

export default async function PaginaRelatorios({ searchParams }: PageProps<"/relatorios">) {
  const usuario = await exigirUsuario();
  const anoAtual = Number(hoje().slice(0, 4));
  const anoParam = (await searchParams).ano;
  const ano = typeof anoParam === "string" && /^\d{4}$/.test(anoParam) ? Number(anoParam) : anoAtual;

  const config = await obterConfiguracao(usuario.id);
  const linhas = await cobrancasDoAno(usuario.id, ano, config);
  const meses = totaisPorMes(linhas, ano);
  const imoveis = totaisPorImovel(linhas);
  const total = meses.reduce((s, m) => ({ previsto: s.previsto + m.previsto, recebido: s.recebido + m.recebido, emAberto: s.emAberto + m.emAberto }),
    { previsto: 0, recebido: 0, emAberto: 0 });

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Relatórios"
        descricao="Quanto você recebeu ao longo do ano."
        acao={
          <a href={`/relatorios/exportar?ano=${ano}`} className={estiloBotao("secundario")}>
            <Download aria-hidden className="size-5" /> Baixar planilha (Excel)
          </a>
        }
      />

      <nav aria-label="Ano" className="flex items-center justify-between rounded-2xl border border-borda bg-cartao p-2">
        <Link href={`/relatorios?ano=${ano - 1}`} className={estiloBotao("discreto")}><ChevronLeft aria-hidden className="size-6" /> {ano - 1}</Link>
        <p className="text-2xl font-bold">{ano}</p>
        <Link href={`/relatorios?ano=${ano + 1}`} className={estiloBotao("discreto")}>{ano + 1} <ChevronRight aria-hidden className="size-6" /></Link>
      </nav>

      <div className="grid gap-3 sm:grid-cols-3">
        <Cartao><p className="text-suave">Recebido no ano</p><p className="text-3xl font-bold text-green-800">{formatarMoeda(total.recebido)}</p></Cartao>
        <Cartao><p className="text-suave">Previsto</p><p className="text-3xl font-bold">{formatarMoeda(total.previsto)}</p></Cartao>
        <Cartao><p className="text-suave">Em aberto</p><p className="text-3xl font-bold text-red-800">{formatarMoeda(total.emAberto)}</p></Cartao>
      </div>

      {linhas.length === 0 ? (
        <Cartao className="text-center text-lg text-suave">Nenhuma cobrança em {ano}.</Cartao>
      ) : (
        <>
          <Cartao><GraficoMensal meses={meses} /></Cartao>

          <Cartao className="overflow-x-auto">
            <h2 className="mb-3 text-xl font-bold">Mês a mês</h2>
            <table className="w-full min-w-[32rem] text-left">
              <thead className="border-b-2 border-borda text-suave">
                <tr><th className="py-2">Mês</th><th className="py-2 text-right">Previsto</th><th className="py-2 text-right">Recebido</th><th className="py-2 text-right">Em aberto</th></tr>
              </thead>
              <tbody className="divide-y divide-borda">
                {meses.filter((m) => m.previsto > 0 || m.recebido > 0).map((m) => (
                  <tr key={m.competencia}>
                    <td className="py-2 font-bold">
                      <Link href={`/pagamentos?mes=${m.competencia.slice(0, 7)}`} className="underline-offset-4 hover:underline">{nomeDoMes(m.competencia)}</Link>
                    </td>
                    <td className="py-2 text-right tabular-nums">{formatarMoeda(m.previsto)}</td>
                    <td className="py-2 text-right tabular-nums text-green-800">{formatarMoeda(m.recebido)}</td>
                    <td className="py-2 text-right tabular-nums text-red-800">{m.emAberto ? formatarMoeda(m.emAberto) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>

          <Cartao className="overflow-x-auto">
            <h2 className="mb-3 text-xl font-bold">Por imóvel</h2>
            <table className="w-full min-w-[32rem] text-left">
              <thead className="border-b-2 border-borda text-suave">
                <tr><th className="py-2">Imóvel</th><th className="py-2 text-right">Previsto</th><th className="py-2 text-right">Recebido</th><th className="py-2 text-right">Em aberto</th></tr>
              </thead>
              <tbody className="divide-y divide-borda">
                {imoveis.map((i) => (
                  <tr key={i.imovel}>
                    <td className="py-2 font-bold">{i.imovel}</td>
                    <td className="py-2 text-right tabular-nums">{formatarMoeda(i.previsto)}</td>
                    <td className="py-2 text-right tabular-nums text-green-800">{formatarMoeda(i.recebido)}</td>
                    <td className="py-2 text-right tabular-nums text-red-800">{i.emAberto ? formatarMoeda(i.emAberto) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
        </>
      )}
    </div>
  );
}
