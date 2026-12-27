import "server-only";
import { criarClienteServidor } from "../supabase/servidor";
import type { TipoImovel } from "../tipos";

/*
 * Consultas de imóveis e unidades. Toda consulta filtra pelo dono de
 * forma explícita: a conta master enxerga tudo pelo RLS, e as telas
 * comuns devem mostrar só os dados de quem está logado.
 */

export interface ResumoImovel {
  id: string;
  nome: string;
  tipo: TipoImovel;
  endereco: string | null;
  cidade: string | null;
  arquivado: boolean;
  totalUnidades: number;
  ocupadas: number;
}

interface LinhaContratoMinima {
  id: string;
  encerrado_em: string | null;
}

export async function listarImoveis(donoId: string, { arquivados = false } = {}) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("imoveis")
    .select("id, nome, tipo, endereco, cidade, arquivado, unidades(id, arquivada, contratos(id, encerrado_em))")
    .eq("dono_id", donoId)
    .eq("arquivado", arquivados)
    .order("nome");
  if (error) throw new Error("Não foi possível carregar os imóveis.");

  return (data ?? []).map((i): ResumoImovel => {
    const unidades = (i.unidades ?? []).filter((u) => !u.arquivada);
    return {
      id: i.id,
      nome: i.nome,
      tipo: i.tipo as TipoImovel,
      endereco: i.endereco,
      cidade: i.cidade,
      arquivado: i.arquivado,
      totalUnidades: unidades.length,
      ocupadas: unidades.filter((u) =>
        ((u.contratos ?? []) as LinhaContratoMinima[]).some((c) => !c.encerrado_em),
      ).length,
    };
  });
}

export interface ExtraImovel {
  id: string;
  descricao: string;
  valor: number;
  ativo: boolean;
}

export interface UnidadeDoImovel {
  id: string;
  identificacao: string;
  valorAluguel: number;
  diaVencimento: number;
  arquivada: boolean;
  contrato: {
    id: string;
    inquilinoId: string;
    inquilinoNome: string;
    dataInicio: string;
    valorAluguel: number;
  } | null;
}

export interface DetalheImovel {
  id: string;
  nome: string;
  tipo: TipoImovel;
  endereco: string | null;
  cidade: string | null;
  observacoes: string | null;
  arquivado: boolean;
  extras: ExtraImovel[];
  unidades: UnidadeDoImovel[];
}

interface LinhaContratoUnidade {
  id: string;
  encerrado_em: string | null;
  data_inicio: string;
  valor_aluguel: number;
  inquilino_id: string;
  inquilinos: { nome: string } | null;
}

/** Ordena "Apto 2" antes de "Apto 10". */
const comparador = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

export async function obterImovel(donoId: string, imovelId: string): Promise<DetalheImovel | null> {
  const supabase = await criarClienteServidor();
  const { data: i, error } = await supabase
    .from("imoveis")
    .select(
      `id, nome, tipo, endereco, cidade, observacoes, arquivado,
       imovel_extras(id, descricao, valor, ativo, criado_em),
       unidades(id, identificacao, valor_aluguel, dia_vencimento, arquivada,
         contratos(id, encerrado_em, data_inicio, valor_aluguel, inquilino_id, inquilinos(nome)))`,
    )
    .eq("dono_id", donoId)
    .eq("id", imovelId)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar o imóvel.");
  if (!i) return null;

  return {
    id: i.id,
    nome: i.nome,
    tipo: i.tipo as TipoImovel,
    endereco: i.endereco,
    cidade: i.cidade,
    observacoes: i.observacoes,
    arquivado: i.arquivado,
    extras: (i.imovel_extras ?? [])
      .sort((a, b) => a.criado_em.localeCompare(b.criado_em))
      .map((e) => ({ id: e.id, descricao: e.descricao, valor: Number(e.valor), ativo: e.ativo })),
    unidades: (i.unidades ?? [])
      .map((u): UnidadeDoImovel => {
        const ativo = ((u.contratos ?? []) as unknown as LinhaContratoUnidade[]).find(
          (c) => !c.encerrado_em,
        );
        return {
          id: u.id,
          identificacao: u.identificacao,
          valorAluguel: Number(u.valor_aluguel),
          diaVencimento: u.dia_vencimento,
          arquivada: u.arquivada,
          contrato: ativo
            ? {
                id: ativo.id,
                inquilinoId: ativo.inquilino_id,
                inquilinoNome: ativo.inquilinos?.nome ?? "Inquilino",
                dataInicio: ativo.data_inicio,
                valorAluguel: Number(ativo.valor_aluguel),
              }
            : null,
        };
      })
      .sort((a, b) => comparador.compare(a.identificacao, b.identificacao)),
  };
}

export interface DetalheUnidade {
  id: string;
  identificacao: string;
  valorAluguel: number;
  diaVencimento: number;
  observacoes: string | null;
  arquivada: boolean;
  imovel: { id: string; nome: string; tipo: TipoImovel };
}

export async function obterUnidade(donoId: string, unidadeId: string): Promise<DetalheUnidade | null> {
  const supabase = await criarClienteServidor();
  const { data: u, error } = await supabase
    .from("unidades")
    .select("id, identificacao, valor_aluguel, dia_vencimento, observacoes, arquivada, imoveis(id, nome, tipo)")
    .eq("dono_id", donoId)
    .eq("id", unidadeId)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar a unidade.");
  if (!u || !u.imoveis) return null;
  const imovel = u.imoveis as unknown as { id: string; nome: string; tipo: TipoImovel };
  return {
    id: u.id,
    identificacao: u.identificacao,
    valorAluguel: Number(u.valor_aluguel),
    diaVencimento: u.dia_vencimento,
    observacoes: u.observacoes,
    arquivada: u.arquivada,
    imovel,
  };
}
