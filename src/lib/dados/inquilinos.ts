import "server-only";
import { decifrarSeguro } from "../cripto";
import { criarClienteServidor } from "../supabase/servidor";
import type { TipoImovel } from "../tipos";

/*
 * Consultas de inquilinos e contratos, sempre filtradas pelo dono logado.
 * CPF e RG são decifrados só aqui, no servidor.
 */

export interface ContratoResumo {
  id: string;
  dataInicio: string;
  dataFim: string | null;
  controleDesde: string;
  valorAluguel: number;
  diaVencimento: number;
  caucao: number | null;
  ultimoReajusteEm: string | null;
  encerradoEm: string | null;
  observacoes: string | null;
  unidade: { id: string; identificacao: string };
  imovel: { id: string; nome: string; tipo: TipoImovel };
  inquilino: { id: string; nome: string; telefone: string | null; temCpf: boolean };
}

const SELECAO_CONTRATO = `id, data_inicio, data_fim, controle_desde, valor_aluguel, dia_vencimento, caucao,
  ultimo_reajuste_em, encerrado_em, observacoes,
  unidades(id, identificacao, imoveis(id, nome, tipo)),
  inquilinos(id, nome, telefone, cpf_final)`;

interface LinhaContrato {
  id: string;
  data_inicio: string;
  data_fim: string | null;
  controle_desde: string;
  valor_aluguel: number;
  dia_vencimento: number;
  caucao: number | null;
  ultimo_reajuste_em: string | null;
  encerrado_em: string | null;
  observacoes: string | null;
  unidades: { id: string; identificacao: string; imoveis: { id: string; nome: string; tipo: TipoImovel } | null } | null;
  inquilinos: { id: string; nome: string; telefone: string | null; cpf_final: string | null } | null;
}

function mapearContrato(c: LinhaContrato): ContratoResumo {
  return {
    id: c.id,
    dataInicio: c.data_inicio,
    dataFim: c.data_fim,
    controleDesde: c.controle_desde,
    valorAluguel: Number(c.valor_aluguel),
    diaVencimento: c.dia_vencimento,
    caucao: c.caucao == null ? null : Number(c.caucao),
    ultimoReajusteEm: c.ultimo_reajuste_em,
    encerradoEm: c.encerrado_em,
    observacoes: c.observacoes,
    unidade: { id: c.unidades?.id ?? "", identificacao: c.unidades?.identificacao ?? "" },
    imovel: c.unidades?.imoveis ?? { id: "", nome: "", tipo: "outro" },
    inquilino: {
      id: c.inquilinos?.id ?? "",
      nome: c.inquilinos?.nome ?? "",
      telefone: c.inquilinos?.telefone ?? null,
      temCpf: Boolean(c.inquilinos?.cpf_final),
    },
  };
}

/** Contratos do dono (ativos por padrão), com unidade, imóvel e inquilino. */
export async function listarContratos(donoId: string, { incluirEncerrados = false } = {}) {
  const supabase = await criarClienteServidor();
  let consulta = supabase.from("contratos").select(SELECAO_CONTRATO).eq("dono_id", donoId);
  if (!incluirEncerrados) consulta = consulta.is("encerrado_em", null);
  const { data, error } = await consulta.order("data_inicio", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os contratos.");
  return (data as unknown as LinhaContrato[]).map(mapearContrato);
}

export async function contratosDaUnidade(donoId: string, unidadeId: string) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("contratos")
    .select(SELECAO_CONTRATO)
    .eq("dono_id", donoId)
    .eq("unidade_id", unidadeId)
    .order("data_inicio", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os contratos.");
  return (data as unknown as LinhaContrato[]).map(mapearContrato);
}

export async function obterContrato(donoId: string, contratoId: string) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("contratos")
    .select(SELECAO_CONTRATO)
    .eq("dono_id", donoId)
    .eq("id", contratoId)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar o contrato.");
  return data ? mapearContrato(data as unknown as LinhaContrato) : null;
}

export interface Reajuste {
  id: string;
  data: string;
  valorAnterior: number;
  valorNovo: number;
  observacao: string | null;
}

export async function reajustesDoContrato(donoId: string, contratoId: string): Promise<Reajuste[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("reajustes")
    .select("id, data, valor_anterior, valor_novo, observacao")
    .eq("dono_id", donoId)
    .eq("contrato_id", contratoId)
    .order("data", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os reajustes.");
  return data.map((r) => ({
    id: r.id,
    data: r.data,
    valorAnterior: Number(r.valor_anterior),
    valorNovo: Number(r.valor_novo),
    observacao: r.observacao,
  }));
}

export interface ResumoInquilino {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  cpfFinal: string | null;
  arquivado: boolean;
  contratosAtivos: { unidade: string; imovel: string; dataInicio: string }[];
}

export async function listarInquilinos(donoId: string, { arquivados = false } = {}) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("inquilinos")
    .select(
      "id, nome, telefone, email, cpf_final, cpf_indice, arquivado, contratos(data_inicio, encerrado_em, unidades(identificacao, imoveis(nome)))",
    )
    .eq("dono_id", donoId)
    .eq("arquivado", arquivados)
    .order("nome");
  if (error) throw new Error("Não foi possível carregar os inquilinos.");
  return data.map((i) => ({
    id: i.id,
    nome: i.nome,
    telefone: i.telefone,
    email: i.email,
    cpfFinal: i.cpf_final,
    cpfIndice: i.cpf_indice,
    arquivado: i.arquivado,
    contratosAtivos: (
      (i.contratos ?? []) as unknown as {
        data_inicio: string;
        encerrado_em: string | null;
        unidades: { identificacao: string; imoveis: { nome: string } | null } | null;
      }[]
    )
      .filter((c) => !c.encerrado_em)
      .map((c) => ({
        unidade: c.unidades?.identificacao ?? "",
        imovel: c.unidades?.imoveis?.nome ?? "",
        dataInicio: c.data_inicio,
      })),
  }));
}

export interface DetalheInquilino {
  id: string;
  nome: string;
  cpf: string | null;
  rg: string | null;
  telefone: string | null;
  email: string | null;
  contatoEmergenciaNome: string | null;
  contatoEmergenciaTelefone: string | null;
  observacoes: string | null;
  arquivado: boolean;
  contratos: ContratoResumo[];
}

export async function obterInquilino(donoId: string, inquilinoId: string): Promise<DetalheInquilino | null> {
  const supabase = await criarClienteServidor();
  const { data: i, error } = await supabase
    .from("inquilinos")
    .select(
      "id, nome, cpf_cifrado, rg_cifrado, telefone, email, contato_emergencia_nome, contato_emergencia_telefone, observacoes, arquivado",
    )
    .eq("dono_id", donoId)
    .eq("id", inquilinoId)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar o inquilino.");
  if (!i) return null;

  const { data: contratos, error: erroContratos } = await supabase
    .from("contratos")
    .select(SELECAO_CONTRATO)
    .eq("dono_id", donoId)
    .eq("inquilino_id", inquilinoId)
    .order("data_inicio", { ascending: false });
  if (erroContratos) throw new Error("Não foi possível carregar os contratos.");

  return {
    id: i.id,
    nome: i.nome,
    cpf: decifrarSeguro(i.cpf_cifrado),
    rg: decifrarSeguro(i.rg_cifrado),
    telefone: i.telefone,
    email: i.email,
    contatoEmergenciaNome: i.contato_emergencia_nome,
    contatoEmergenciaTelefone: i.contato_emergencia_telefone,
    observacoes: i.observacoes,
    arquivado: i.arquivado,
    contratos: (contratos as unknown as LinhaContrato[]).map(mapearContrato),
  };
}

/** Lista simples para escolher um inquilino já cadastrado. */
export async function opcoesDeInquilino(donoId: string) {
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from("inquilinos")
    .select("id, nome")
    .eq("dono_id", donoId)
    .eq("arquivado", false)
    .order("nome");
  return data ?? [];
}
