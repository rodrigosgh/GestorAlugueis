import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Wallet } from "lucide-react";
import { CartoesResumo } from "@/components/CartoesResumo";
import { LinhaPagamento } from "@/components/LinhaPagamento";
import { CabecalhoPagina, EstadoVazio, LinkBotao, estiloBotao, juntar } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { gerarCobrancas, pagamentosDoMes } from "@/lib/dados/pagamentos";
import { hoje, inicioDoMes, somarMeses } from "@/lib/datas";
import { nomeDoMes } from "@/lib/formatar";
import { paraLinha, resumir } from "@/lib/linhas";

export const metadata: Metadata = { title: "Pagamentos" };

const FILTROS = [
  { valor: "todos", texto: "Todos" },
  { valor: "abertos", texto: "Em aberto" },
  { valor: "atrasados", texto: "Atrasados" },
  { valor: "pagos", texto: "Pagos" },
] as const;

export default async function PaginaPagamentos({ searchParams }: PageProps<"/pagamentos">) {
  const usuario = await exigirUsuario();
  const parametros = await searchParams;
  const dataHoje = hoje();
  const mesAtual = inicioDoMes(dataHoje);
  const mesParam = typeof parametros.mes === "string" && /^\d{4}-\d{2}$/.test(parametros.mes) ? `${parametros.mes}-01` : mesAtual;
  const filtro = FILTROS.find((f) => f.valor === parametros.ver)?.valor ?? "todos";
  const ehMesAtual = mesParam === mesAtual;

  await gerarCobrancas();
  const config = await obterConfiguracao(usuario.id);
  const { doMes, anteriores } = await pagamentosDoMes(usuario.id, mesParam, config, {
    incluirAtrasadosAnteriores: ehMesAtual,
  });
  const resumo = resumir(doMes, anteriores, dataHoje);

  const filtrar = (lista: typeof doMes) =>
    lista.filter((p) =>
      filtro === "todos" ? true
        : filtro === "pagos" ? p.situacao === "pago"
          : filtro === "atrasados" ? p.emAberto > 0 && p.vencimento < dataHoje
            : p.emAberto > 0,
    );
  const lista = filtrar(doMes);
  const listaAnteriores = filtro === "pagos" ? [] : anteriores;

  const anterior = somarMeses(mesParam, -1).slice(0, 7);
  const proximo = somarMeses(mesParam, 1).slice(0, 7);
  const link = (mes: string, ver = filtro) => `/pagamentos?mes=${mes}${ver !== "todos" ? `&ver=${ver}` : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Pagamentos" descricao="Marque quem pagou com um toque." />

      <nav aria-label="Mês" className="flex items-center justify-between gap-2 rounded-2xl border border-borda bg-cartao p-2">
        <Link href={link(anterior)} className={estiloBotao("discreto")} aria-label="Mês anterior">
          <ChevronLeft aria-hidden className="size-6" /> <span className="hidden sm:inline">{nomeDoMes(`${anterior}-01`)}</span>
        </Link>
        <p className="text-center text-xl font-bold">
          {nomeDoMes(mesParam)} de {mesParam.slice(0, 4)}
          {!ehMesAtual && (
            <Link href="/pagamentos" className="block text-sm font-bold text-marca underline">Voltar para o mês atual</Link>
          )}
        </p>
        <Link href={link(proximo)} className={estiloBotao("discreto")} aria-label="Próximo mês">
          <span className="hidden sm:inline">{nomeDoMes(`${proximo}-01`)}</span> <ChevronRight aria-hidden className="size-6" />
        </Link>
      </nav>

      <CartoesResumo resumo={resumo} />

      <nav aria-label="Filtro" className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <Link key={f.valor} href={link(mesParam.slice(0, 7), f.valor)} aria-current={filtro === f.valor ? "true" : undefined}
            className={juntar(
              "min-h-11 rounded-full border-2 px-4 py-2 font-bold",
              filtro === f.valor ? "border-marca bg-marca text-white" : "border-borda bg-cartao hover:border-marca",
            )}>
            {f.texto}
          </Link>
        ))}
      </nav>

      {listaAnteriores.length > 0 && (
        <section aria-labelledby="titulo-anteriores" className="flex flex-col gap-3">
          <h2 id="titulo-anteriores" className="text-xl font-bold text-red-800">Atrasados de meses anteriores</h2>
          <ul className="flex flex-col gap-3">
            {listaAnteriores.map((p) => (
              <LinhaPagamento key={p.id} dados={paraLinha(p, config, dataHoje, { mostrarMes: true })} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="titulo-mes" className="flex flex-col gap-3">
        <h2 id="titulo-mes" className="text-xl font-bold">Cobranças de {nomeDoMes(mesParam).toLowerCase()}</h2>
        {doMes.length === 0 ? (
          <EstadoVazio
            icone={Wallet}
            titulo="Nenhuma cobrança neste mês"
            texto="As cobranças aparecem aqui sozinhas quando há contratos ativos. Elas são criadas até 15 dias antes do vencimento."
            acao={<LinkBotao href="/imoveis" variante="secundario">Ver imóveis</LinkBotao>}
          />
        ) : lista.length === 0 ? (
          <p className="rounded-2xl border border-borda bg-cartao p-6 text-center text-lg text-suave">
            Nenhuma cobrança neste filtro. 🎉
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {lista.map((p) => (
              <LinhaPagamento key={p.id} dados={paraLinha(p, config, dataHoje)} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
