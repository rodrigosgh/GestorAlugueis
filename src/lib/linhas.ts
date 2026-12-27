import "server-only";
import type { DadosLinha } from "@/components/LinhaPagamento";
import type { Configuracao } from "./dados/configuracoes";
import type { Pagamento } from "./dados/pagamentos";
import { diasEntre } from "./datas";
import { formatarData, formatarMoeda, nomeDoMes } from "./formatar";
import { linkDeCobranca } from "./mensagens";
import { FORMAS_PAGAMENTO } from "./tipos";

/** Converte um pagamento nos dados exibidos por <LinhaPagamento>. */
export function paraLinha(p: Pagamento, config: Configuracao, hoje: string, { mostrarMes = false } = {}): DadosLinha {
  const dias = diasEntre(hoje, p.vencimento);
  const detalhe =
    p.situacao === "atrasado"
      ? `há ${-dias} ${dias === -1 ? "dia" : "dias"}`
      : p.situacao === "a_vencer"
        ? `em ${dias} ${dias === 1 ? "dia" : "dias"}`
        : p.situacao === "parcial"
          ? `faltam ${formatarMoeda(p.emAberto)}`
          : undefined;

  const mes = `${nomeDoMes(p.competencia)}/${p.competencia.slice(0, 4)}`;
  return {
    id: p.id,
    titulo: `${p.unidade.identificacao} · ${p.inquilino.nome}`,
    subtitulo: mostrarMes ? `${p.imovel.nome} · ${mes}` : p.imovel.nome,
    situacao: p.situacao,
    detalheSituacao: detalhe,
    valorTexto: formatarMoeda(p.valorPago ?? p.valorTotal),
    emAberto: p.emAberto,
    emAbertoTexto: formatarMoeda(p.emAberto),
    vencimentoTexto: `Vence ${formatarData(p.vencimento)}`,
    pagamentoTexto:
      p.pagoEm && p.valorPago
        ? `Recebido ${formatarMoeda(p.valorPago)} em ${formatarData(p.pagoEm)}${p.formaPagamento ? ` · ${FORMAS_PAGAMENTO[p.formaPagamento]}` : ""}`
        : undefined,
    linkWhatsapp: linkDeCobranca(p, config),
    hoje,
    temEncargos: (config.cobrar_multa || config.cobrar_juros) && p.vencimento < hoje,
  };
}

export interface Resumo {
  previsto: number;
  recebido: number;
  aReceber: number;
  atrasado: number;
  quantidadeAtrasados: number;
  quantidadePagos: number;
  total: number;
}

export function resumir(doMes: Pagamento[], anteriores: Pagamento[], hoje: string): Resumo {
  const ativos = doMes.filter((p) => !p.dispensado);
  const atrasadoMes = ativos.filter((p) => p.emAberto > 0 && p.vencimento < hoje);
  return {
    previsto: ativos.reduce((s, p) => s + p.valorTotal + p.encargos, 0),
    recebido: ativos.reduce((s, p) => s + (p.valorPago ?? 0), 0),
    aReceber: ativos.filter((p) => p.emAberto > 0 && p.vencimento >= hoje).reduce((s, p) => s + p.emAberto, 0),
    atrasado: [...atrasadoMes, ...anteriores].reduce((s, p) => s + p.emAberto, 0),
    quantidadeAtrasados: atrasadoMes.length + anteriores.length,
    quantidadePagos: ativos.filter((p) => p.situacao === "pago").length,
    total: ativos.length,
  };
}
