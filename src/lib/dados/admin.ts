import "server-only";
import { criarClienteServidor } from "../supabase/servidor";
import type { SituacaoConta } from "../auth";

/*
 * Consultas da conta master. O banco confere se quem chama é master
 * (função master_resumo_donos e regras de RLS de leitura).
 */

export interface ResumoDono {
  id: string;
  nome: string;
  email: string;
  situacao: SituacaoConta;
  criadoEm: string;
  master: boolean;
  imoveis: number;
  unidades: number;
  ocupadas: number;
  inquilinos: number;
  previstoMes: number;
  recebidoMes: number;
  atrasados: number;
}

export async function resumoDosDonos(): Promise<ResumoDono[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("master_resumo_donos");
  if (error || !data) throw new Error("Não foi possível carregar os donos.");
  return data.map((d) => ({
    id: d.id,
    nome: d.nome,
    email: d.email,
    situacao: d.situacao as SituacaoConta,
    criadoEm: d.criado_em,
    master: d.master,
    imoveis: Number(d.imoveis),
    unidades: Number(d.unidades),
    ocupadas: Number(d.unidades_ocupadas),
    inquilinos: Number(d.inquilinos),
    previstoMes: Number(d.previsto_mes),
    recebidoMes: Number(d.recebido_mes),
    atrasados: Number(d.atrasados),
  }));
}

export async function auditoriaDoDono(donoId: string, limite = 30) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("auditoria")
    .select("id, tabela, acao, criado_em, usuario_id")
    .eq("dono_id", donoId)
    .order("criado_em", { ascending: false })
    .limit(limite);
  if (error) throw new Error("Não foi possível carregar o histórico.");
  return data;
}
