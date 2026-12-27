import type { Situacao } from "./cobranca";
import { diasEntre, mesesCompletos, proximoAniversario, tempoDecorrido } from "./datas";
import { formatarData, formatarMoeda } from "./formatar";

/*
 * Avisos inteligentes do painel. Função pura: recebe os dados e as
 * preferências do dono e devolve a lista ordenada por importância.
 */

export type TipoAviso =
  | "atraso"
  | "vencimento"
  | "fim_contrato"
  | "aniversario"
  | "reajuste"
  | "vago"
  | "cadastro_incompleto";

/** 1 = urgente, 2 = atenção, 3 = informação. */
export type Prioridade = 1 | 2 | 3;

export interface Aviso {
  id: string;
  tipo: TipoAviso;
  prioridade: Prioridade;
  titulo: string;
  texto: string;
  link: string;
  textoLink: string;
}

export interface PreferenciasAvisos {
  aviso_atraso: boolean;
  aviso_vencimento: boolean;
  aviso_vencimento_dias: number;
  aviso_fim_contrato: boolean;
  aviso_fim_contrato_dias: number;
  aviso_aniversario: boolean;
  aviso_reajuste: boolean;
  aviso_reajuste_meses: number;
  aviso_vago: boolean;
  aviso_vago_dias: number;
  aviso_cadastro_incompleto: boolean;
}

export interface EntradaAvisos {
  hoje: string;
  pagamentos: {
    id: string;
    situacao: Situacao;
    vencimento: string;
    emAberto: number;
    inquilino: string;
    unidade: string;
  }[];
  contratos: {
    id: string;
    unidadeId: string;
    unidade: string;
    inquilinoId: string;
    inquilino: string;
    telefone: string | null;
    temCpf: boolean;
    dataInicio: string;
    dataFim: string | null;
    ultimoReajusteEm: string | null;
  }[];
  vagas: { unidadeId: string; unidade: string; vagaDesde: string }[];
}

function dias(n: number) {
  return `${n} ${n === 1 ? "dia" : "dias"}`;
}

export function gerarAvisos(e: EntradaAvisos, p: PreferenciasAvisos): Aviso[] {
  const avisos: Aviso[] = [];

  for (const pg of e.pagamentos) {
    if (pg.emAberto <= 0) continue;
    const atraso = diasEntre(pg.vencimento, e.hoje);
    if (p.aviso_atraso && atraso > 0) {
      avisos.push({
        id: `atraso-${pg.id}`,
        tipo: "atraso",
        prioridade: 1,
        titulo: `${pg.inquilino} está com o aluguel atrasado`,
        texto: `${pg.unidade} · venceu há ${dias(atraso)} · ${formatarMoeda(pg.emAberto)} em aberto`,
        link: `/pagamentos/${pg.id}`,
        textoLink: "Ver cobrança",
      });
    } else if (p.aviso_vencimento && atraso <= 0 && -atraso <= p.aviso_vencimento_dias) {
      avisos.push({
        id: `vencimento-${pg.id}`,
        tipo: "vencimento",
        prioridade: 2,
        titulo: atraso === 0 ? `Aluguel de ${pg.inquilino} vence hoje` : `Aluguel de ${pg.inquilino} vence em ${dias(-atraso)}`,
        texto: `${pg.unidade} · ${formatarMoeda(pg.emAberto)} · ${formatarData(pg.vencimento)}`,
        link: `/pagamentos/${pg.id}`,
        textoLink: "Ver cobrança",
      });
    }
  }

  for (const c of e.contratos) {
    const linkUnidade = `/unidades/${c.unidadeId}`;

    if (p.aviso_fim_contrato && c.dataFim) {
      const faltam = diasEntre(e.hoje, c.dataFim);
      if (faltam < 0) {
        avisos.push({
          id: `fim-${c.id}`, tipo: "fim_contrato", prioridade: 2,
          titulo: `Contrato de ${c.inquilino} venceu`,
          texto: `${c.unidade} · terminou em ${formatarData(c.dataFim)}. Renove ou encerre o contrato.`,
          link: linkUnidade, textoLink: "Ver contrato",
        });
      } else if (faltam <= p.aviso_fim_contrato_dias) {
        avisos.push({
          id: `fim-${c.id}`, tipo: "fim_contrato", prioridade: faltam <= 30 ? 2 : 3,
          titulo: `Contrato de ${c.inquilino} termina em ${dias(faltam)}`,
          texto: `${c.unidade} · fim em ${formatarData(c.dataFim)}`,
          link: linkUnidade, textoLink: "Ver contrato",
        });
      }
    }

    if (p.aviso_aniversario) {
      const { data, anos } = proximoAniversario(c.dataInicio, e.hoje);
      const faltam = diasEntre(e.hoje, data);
      if (faltam <= 30) {
        avisos.push({
          id: `aniversario-${c.id}`, tipo: "aniversario", prioridade: 3,
          titulo: faltam === 0
            ? `Contrato de ${c.inquilino} faz ${anos} ${anos === 1 ? "ano" : "anos"} hoje`
            : `Contrato de ${c.inquilino} faz ${anos} ${anos === 1 ? "ano" : "anos"} em ${dias(faltam)}`,
          texto: `${c.unidade} · ${formatarData(data)}. Bom momento para conversar sobre o reajuste.`,
          link: linkUnidade, textoLink: "Ver contrato",
        });
      }
    }

    if (p.aviso_reajuste) {
      const base = c.ultimoReajusteEm ?? c.dataInicio;
      if (mesesCompletos(base, e.hoje) >= p.aviso_reajuste_meses) {
        avisos.push({
          id: `reajuste-${c.id}`, tipo: "reajuste", prioridade: 3,
          titulo: `${c.inquilino} está sem reajuste há ${tempoDecorrido(base, e.hoje)}`,
          texto: `${c.unidade} · ${c.ultimoReajusteEm ? `último em ${formatarData(c.ultimoReajusteEm)}` : "nunca reajustado"}`,
          link: linkUnidade, textoLink: "Registrar reajuste",
        });
      }
    }

    if (p.aviso_cadastro_incompleto && (!c.telefone || !c.temCpf)) {
      const falta = [!c.telefone && "telefone", !c.temCpf && "CPF"].filter(Boolean).join(" e ");
      avisos.push({
        id: `cadastro-${c.inquilinoId}`, tipo: "cadastro_incompleto", prioridade: 3,
        titulo: `Cadastro de ${c.inquilino} sem ${falta}`,
        texto: !c.telefone ? "Sem telefone não dá para cobrar pelo WhatsApp." : "Complete os dados do inquilino.",
        link: `/inquilinos/${c.inquilinoId}/editar`, textoLink: "Completar cadastro",
      });
    }
  }

  if (p.aviso_vago) {
    for (const v of e.vagas) {
      const vago = diasEntre(v.vagaDesde, e.hoje);
      if (vago >= p.aviso_vago_dias) {
        avisos.push({
          id: `vago-${v.unidadeId}`, tipo: "vago", prioridade: 3,
          titulo: `${v.unidade} está vago há ${tempoDecorrido(v.vagaDesde, e.hoje)}`,
          texto: "Sem inquilino gerando renda.",
          link: `/unidades/${v.unidadeId}`, textoLink: "Ver apartamento",
        });
      }
    }
  }

  // Sem duplicar avisos de cadastro do mesmo inquilino com vários contratos.
  const vistos = new Set<string>();
  return avisos
    .filter((a) => (vistos.has(a.id) ? false : (vistos.add(a.id), true)))
    .sort((a, b) => a.prioridade - b.prioridade);
}
