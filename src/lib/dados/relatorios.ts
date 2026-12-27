import "server-only";
import type { Configuracao } from "./configuracoes";
import { criarClienteServidor } from "../supabase/servidor";
import { situacaoDaCobranca, valorEmAberto } from "../cobranca";
import { hoje } from "../datas";
import type { FormaPagamento } from "../tipos";

export interface LinhaRelatorio {
  competencia: string;
  vencimento: string;
  imovel: string;
  unidade: string;
  inquilino: string;
  valorTotal: number;
  encargos: number;
  valorPago: number;
  pagoEm: string | null;
  forma: FormaPagamento | null;
  emAberto: number;
  dispensado: boolean;
  situacao: ReturnType<typeof situacaoDaCobranca>;
}

/** Todas as cobranças do ano do dono, prontas para totais e exportação. */
export async function cobrancasDoAno(donoId: string, ano: number, regras: Configuracao): Promise<LinhaRelatorio[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("pagamentos")
    .select(
      `competencia, vencimento, valor_total, encargos, valor_pago, pago_em, forma_pagamento, dispensado,
       contratos(inquilinos(nome), unidades(identificacao, imoveis(nome)))`,
    )
    .eq("dono_id", donoId)
    .gte("competencia", `${ano}-01-01`)
    .lte("competencia", `${ano}-12-01`)
    .order("competencia");
  if (error) throw new Error("Não foi possível carregar o relatório.");
  const dataHoje = hoje();
  return data.map((l) => {
    const c = l.contratos as unknown as {
      inquilinos: { nome: string } | null;
      unidades: { identificacao: string; imoveis: { nome: string } | null } | null;
    } | null;
    const dados = {
      vencimento: l.vencimento,
      valorTotal: Number(l.valor_total ?? 0),
      encargos: Number(l.encargos),
      valorPago: l.valor_pago == null ? null : Number(l.valor_pago),
      pagoEm: l.pago_em,
      dispensado: l.dispensado,
    };
    return {
      competencia: l.competencia,
      vencimento: l.vencimento,
      imovel: c?.unidades?.imoveis?.nome ?? "",
      unidade: c?.unidades?.identificacao ?? "",
      inquilino: c?.inquilinos?.nome ?? "",
      valorTotal: dados.valorTotal,
      encargos: dados.encargos,
      valorPago: dados.valorPago ?? 0,
      pagoEm: l.pago_em,
      forma: l.forma_pagamento as FormaPagamento | null,
      emAberto: valorEmAberto(dados, regras, dataHoje),
      dispensado: l.dispensado,
      situacao: situacaoDaCobranca(dados, dataHoje),
    };
  });
}

export interface TotalMes {
  competencia: string;
  previsto: number;
  recebido: number;
  emAberto: number;
}

export function totaisPorMes(linhas: LinhaRelatorio[], ano: number): TotalMes[] {
  return Array.from({ length: 12 }, (_, i) => {
    const competencia = `${ano}-${String(i + 1).padStart(2, "0")}-01`;
    const doMes = linhas.filter((l) => l.competencia === competencia && !l.dispensado);
    return {
      competencia,
      previsto: doMes.reduce((s, l) => s + l.valorTotal + l.encargos, 0),
      recebido: doMes.reduce((s, l) => s + l.valorPago, 0),
      emAberto: doMes.reduce((s, l) => s + l.emAberto, 0),
    };
  });
}

export function totaisPorImovel(linhas: LinhaRelatorio[]) {
  const mapa = new Map<string, { imovel: string; previsto: number; recebido: number; emAberto: number }>();
  for (const l of linhas) {
    if (l.dispensado) continue;
    const t = mapa.get(l.imovel) ?? { imovel: l.imovel, previsto: 0, recebido: 0, emAberto: 0 };
    t.previsto += l.valorTotal + l.encargos;
    t.recebido += l.valorPago;
    t.emAberto += l.emAberto;
    mapa.set(l.imovel, t);
  }
  return [...mapa.values()].sort((a, b) => b.recebido - a.recebido);
}
