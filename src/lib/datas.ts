/*
 * Datas sempre como texto "AAAA-MM-DD" no horário de Brasília. Evita os
 * erros clássicos de fuso horário (ex.: dia 1º virar dia 31 do mês anterior).
 */

const FUSO = "America/Sao_Paulo";

/** Hoje em Brasília: "2026-12-27". */
export function hoje(agora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

/** Primeiro dia do mês: "2026-12-27" → "2026-12-01". */
export function inicioDoMes(data: string): string {
  return `${data.slice(0, 7)}-01`;
}

function partes(data: string) {
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  return { a, m, d };
}

function paraUtc(data: string) {
  const { a, m, d } = partes(data);
  return Date.UTC(a, m - 1, d);
}

/** Diferença em dias (b - a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((paraUtc(b) - paraUtc(a)) / 86_400_000);
}

/** Soma meses mantendo o dia válido: 31/01 + 1 mês = 28 ou 29/02. */
export function somarMeses(data: string, meses: number): string {
  const { a, m, d } = partes(data);
  const total = a * 12 + (m - 1) + meses;
  const ano = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${ano}-${String(mes).padStart(2, "0")}-${String(Math.min(d, ultimo)).padStart(2, "0")}`;
}

/** Meses completos entre duas datas. */
export function mesesCompletos(inicio: string, fim: string): number {
  const i = partes(inicio);
  const f = partes(fim);
  let meses = (f.a - i.a) * 12 + (f.m - i.m);
  if (f.d < i.d) meses -= 1;
  return Math.max(0, meses);
}

/** Tempo por extenso: "2 anos e 3 meses", "5 meses", "12 dias", "hoje". */
export function tempoDecorrido(inicio: string, fim = hoje()): string {
  const meses = mesesCompletos(inicio, fim);
  if (meses === 0) {
    const dias = Math.max(0, diasEntre(inicio, fim));
    if (dias === 0) return "hoje";
    return `${dias} ${dias === 1 ? "dia" : "dias"}`;
  }
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const textoAnos = anos ? `${anos} ${anos === 1 ? "ano" : "anos"}` : "";
  const textoMeses = resto ? `${resto} ${resto === 1 ? "mês" : "meses"}` : "";
  return [textoAnos, textoMeses].filter(Boolean).join(" e ");
}

/** Próximo aniversário (ex.: do contrato) a partir de hoje, inclusive. */
export function proximoAniversario(inicio: string, referencia = hoje()): { data: string; anos: number } {
  const anosPassados = Math.floor(mesesCompletos(inicio, referencia) / 12);
  for (const anos of [anosPassados, anosPassados + 1]) {
    const data = somarMeses(inicio, anos * 12);
    if (anos > 0 && data >= referencia) return { data, anos };
  }
  return { data: somarMeses(inicio, (anosPassados + 1) * 12), anos: anosPassados + 1 };
}
