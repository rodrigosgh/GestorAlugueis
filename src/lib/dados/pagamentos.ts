import "server-only";
import { situacaoDaCobranca, valorEmAberto, type RegrasAtraso, type Situacao } from "../cobranca";
import { hoje } from "../datas";
import { criarClienteServidor } from "../supabase/servidor";
import type { Extra, FormaPagamento, TipoImovel } from "../tipos";

/*
 * Consultas de pagamentos. Sempre filtradas pelo dono logado. Antes de
 * listar, as cobranças do mês são geradas (função idempotente do banco).
 */

export interface Pagamento {
  id: string;
  contratoId: string;
  competencia: string;
  vencimento: string;
  valorAluguel: number;
  extras: Extra[];
  valorTotal: number;
  encargos: number;
  valorPago: number | null;
  pagoEm: string | null;
  formaPagamento: FormaPagamento | null;
  dispensado: boolean;
  observacao: string | null;
  situacao: Situacao;
  emAberto: number;
  inquilino: { id: string; nome: string; telefone: string | null };
  unidade: { id: string; identificacao: string };
  imovel: { id: string; nome: string; tipo: TipoImovel };
}

const SELECAO = `id, contrato_id, competencia, vencimento, valor_aluguel, extras, valor_total, encargos,
  valor_pago, pago_em, forma_pagamento, dispensado, observacao,
  contratos(inquilinos(id, nome, telefone), unidades(id, identificacao, imoveis(id, nome, tipo)))`;

interface Linha {
  id: string;
  contrato_id: string;
  competencia: string;
  vencimento: string;
  valor_aluguel: number;
  extras: unknown;
  valor_total: number | null;
  encargos: number;
  valor_pago: number | null;
  pago_em: string | null;
  forma_pagamento: string | null;
  dispensado: boolean;
  observacao: string | null;
  contratos: {
    inquilinos: { id: string; nome: string; telefone: string | null } | null;
    unidades: { id: string; identificacao: string; imoveis: { id: string; nome: string; tipo: TipoImovel } | null } | null;
  } | null;
}

function mapear(l: Linha, regras: RegrasAtraso, dataHoje: string): Pagamento {
  const dados = {
    vencimento: l.vencimento,
    valorTotal: Number(l.valor_total ?? 0),
    encargos: Number(l.encargos),
    valorPago: l.valor_pago == null ? null : Number(l.valor_pago),
    pagoEm: l.pago_em,
    dispensado: l.dispensado,
  };
  return {
    id: l.id,
    contratoId: l.contrato_id,
    competencia: l.competencia,
    valorAluguel: Number(l.valor_aluguel),
    extras: (Array.isArray(l.extras) ? l.extras : []) as Extra[],
    formaPagamento: l.forma_pagamento as FormaPagamento | null,
    observacao: l.observacao,
    ...dados,
    situacao: situacaoDaCobranca(dados, dataHoje),
    emAberto: valorEmAberto(dados, regras, dataHoje),
    inquilino: l.contratos?.inquilinos ?? { id: "", nome: "", telefone: null },
    unidade: { id: l.contratos?.unidades?.id ?? "", identificacao: l.contratos?.unidades?.identificacao ?? "" },
    imovel: l.contratos?.unidades?.imoveis ?? { id: "", nome: "", tipo: "outro" },
  };
}

export async function gerarCobrancas() {
  const supabase = await criarClienteServidor();
  await supabase.rpc("gerar_pagamentos");
}

const comparador = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

function ordenar(lista: Pagamento[]) {
  return lista.sort(
    (a, b) =>
      comparador.compare(a.imovel.nome, b.imovel.nome) ||
      comparador.compare(a.unidade.identificacao, b.unidade.identificacao) ||
      a.competencia.localeCompare(b.competencia),
  );
}

/** Cobranças de um mês e, opcionalmente, as atrasadas de meses anteriores. */
export async function pagamentosDoMes(donoId: string, competencia: string, regras: RegrasAtraso, { incluirAtrasadosAnteriores = false } = {}) {
  const supabase = await criarClienteServidor();
  const dataHoje = hoje();

  const { data, error } = await supabase
    .from("pagamentos")
    .select(SELECAO)
    .eq("dono_id", donoId)
    .eq("competencia", competencia);
  if (error) throw new Error("Não foi possível carregar os pagamentos.");
  const doMes = ordenar((data as unknown as Linha[]).map((l) => mapear(l, regras, dataHoje)));

  let anteriores: Pagamento[] = [];
  if (incluirAtrasadosAnteriores) {
    const { data: antigos, error: erroAntigos } = await supabase
      .from("pagamentos")
      .select(SELECAO)
      .eq("dono_id", donoId)
      .lt("competencia", competencia)
      .eq("dispensado", false)
      .lt("vencimento", dataHoje)
      .order("vencimento");
    if (erroAntigos) throw new Error("Não foi possível carregar os pagamentos.");
    anteriores = (antigos as unknown as Linha[])
      .map((l) => mapear(l, regras, dataHoje))
      .filter((p) => p.emAberto > 0);
  }
  return { doMes, anteriores };
}

/** Todas as cobranças em aberto (atrasadas ou não) do dono. */
export async function pagamentosEmAberto(donoId: string, regras: RegrasAtraso) {
  const supabase = await criarClienteServidor();
  const dataHoje = hoje();
  const { data, error } = await supabase
    .from("pagamentos")
    .select(SELECAO)
    .eq("dono_id", donoId)
    .eq("dispensado", false)
    .order("vencimento");
  if (error) throw new Error("Não foi possível carregar os pagamentos.");
  return (data as unknown as Linha[]).map((l) => mapear(l, regras, dataHoje)).filter((p) => p.emAberto > 0);
}

export async function pagamentosDoContrato(donoId: string, contratoId: string, regras: RegrasAtraso, limite = 24) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("pagamentos")
    .select(SELECAO)
    .eq("dono_id", donoId)
    .eq("contrato_id", contratoId)
    .order("competencia", { ascending: false })
    .limit(limite);
  if (error) throw new Error("Não foi possível carregar os pagamentos.");
  const dataHoje = hoje();
  return (data as unknown as Linha[]).map((l) => mapear(l, regras, dataHoje));
}

export async function obterPagamento(donoId: string, pagamentoId: string, regras: RegrasAtraso) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("pagamentos")
    .select(SELECAO)
    .eq("dono_id", donoId)
    .eq("id", pagamentoId)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar o pagamento.");
  return data ? mapear(data as unknown as Linha, regras, hoje()) : null;
}

/** Intervalo de meses que têm cobranças (para o seletor de mês). */
export async function mesesComCobranca(donoId: string) {
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from("pagamentos")
    .select("competencia")
    .eq("dono_id", donoId)
    .order("competencia")
    .limit(1);
  return data?.[0]?.competencia ?? null;
}
