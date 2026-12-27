import { diasEntre } from "./datas";

/*
 * Regras de cobrança: situação de cada pagamento e encargos por atraso.
 * Funções puras (sem banco), cobertas por testes em cobranca.test.ts.
 */

export type Situacao = "pago" | "parcial" | "atrasado" | "vence_hoje" | "a_vencer" | "dispensado";

export interface RegrasAtraso {
  cobrar_multa: boolean;
  multa_percentual: number;
  cobrar_juros: boolean;
  juros_mensal_percentual: number;
  dias_carencia: number;
}

export interface DadosCobranca {
  vencimento: string;
  valorTotal: number;
  encargos: number;
  valorPago: number | null;
  pagoEm: string | null;
  dispensado: boolean;
}

const centavos = (valor: number) => Math.round(valor * 100) / 100;

export interface Encargos {
  diasAtraso: number;
  multa: number;
  juros: number;
  total: number;
}

/**
 * Multa e juros para pagamento na data de referência.
 * - Dentro da carência: nada é cobrado.
 * - Multa: percentual único sobre o valor.
 * - Juros: percentual ao mês, proporcional aos dias de atraso (pro rata).
 */
export function calcularEncargos(vencimento: string, valor: number, regras: RegrasAtraso, dataReferencia: string): Encargos {
  const diasAtraso = Math.max(0, diasEntre(vencimento, dataReferencia));
  if (diasAtraso === 0 || diasAtraso <= regras.dias_carencia) {
    return { diasAtraso, multa: 0, juros: 0, total: 0 };
  }
  const multa = regras.cobrar_multa ? centavos((valor * regras.multa_percentual) / 100) : 0;
  const juros = regras.cobrar_juros
    ? centavos((valor * (regras.juros_mensal_percentual / 100) * diasAtraso) / 30)
    : 0;
  return { diasAtraso, multa, juros, total: centavos(multa + juros) };
}

/** Situação da cobrança na data de referência (hoje). */
export function situacaoDaCobranca(c: DadosCobranca, hoje: string): Situacao {
  if (c.dispensado) return "dispensado";
  const devido = c.valorTotal + c.encargos;
  if (c.valorPago != null && c.valorPago >= devido - 0.005) return "pago";
  if (c.valorPago != null && c.valorPago > 0) return "parcial";
  if (c.vencimento < hoje) return "atrasado";
  if (c.vencimento === hoje) return "vence_hoje";
  return "a_vencer";
}

/** Quanto falta receber hoje, já com encargos (se configurados). */
export function valorEmAberto(c: DadosCobranca, regras: RegrasAtraso, hoje: string): number {
  const situacao = situacaoDaCobranca(c, hoje);
  if (situacao === "pago" || situacao === "dispensado") return 0;
  if (situacao === "parcial") return centavos(c.valorTotal + c.encargos - (c.valorPago ?? 0));
  return centavos(c.valorTotal + calcularEncargos(c.vencimento, c.valorTotal, regras, hoje).total);
}

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  pago: "Pago",
  parcial: "Pago em parte",
  atrasado: "Atrasado",
  vence_hoje: "Vence hoje",
  a_vencer: "A vencer",
  dispensado: "Dispensado",
};

/** Mensagem de cobrança com as variáveis preenchidas. */
export function montarMensagem(
  modelo: string,
  dados: { nome: string; mes: string; imovel: string; unidade: string; valor: string; vencimento: string; pix: string | null },
): string {
  const pix = dados.pix ? `Chave Pix: ${dados.pix}. ` : "";
  return modelo
    .replaceAll("{nome}", dados.nome.split(" ")[0])
    .replaceAll("{mes}", dados.mes)
    .replaceAll("{imovel}", dados.imovel)
    .replaceAll("{unidade}", dados.unidade)
    .replaceAll("{valor}", dados.valor)
    .replaceAll("{vencimento}", dados.vencimento)
    .replaceAll("{pix}", pix)
    .replace(/\s{2,}/g, " ")
    .trim();
}
