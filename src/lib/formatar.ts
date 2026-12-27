/** Formatação de valores para exibição em português do Brasil. */

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 1234.5 → "R$ 1.234,50" */
export function formatarMoeda(valor: number): string {
  return moeda.format(valor).replace(/ /g, " ");
}

/** "2026-03-09" → "09/03/2026" (sem conversão de fuso horário). */
/**
 * "AAAA-MM-DD" vira "DD/MM/AAAA". Data e hora completas (registros do
 * banco, em UTC) são convertidas antes para o horário de Brasília.
 */
export function formatarData(dataIso: string): string {
  if (dataIso.length > 10) {
    return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date(dataIso));
  }
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2026-03-01" → "março de 2026" */
export function formatarCompetencia(dataIso: string): string {
  const [ano, mes] = dataIso.split("-").map(Number);
  return `${MESES[mes - 1]} de ${ano}`;
}

/** "2026-03-01" → "Março" */
export function nomeDoMes(dataIso: string): string {
  const mes = Number(dataIso.split("-")[1]);
  const nome = MESES[mes - 1];
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

/** Apenas os dígitos: "(11) 98888-7777" → "11988887777" */
export function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, "");
}

/** "11988887777" → "(11) 98888-7777" */
export function formatarTelefone(telefone: string): string {
  const d = somenteDigitos(telefone);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return telefone;
}

/** "12345678909" → "123.456.789-09" */
export function formatarCpf(cpf: string): string {
  const d = somenteDigitos(cpf);
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** Mostra só os 2 últimos dígitos: "***.***.***-09" */
export function mascararCpf(cpf: string): string {
  const d = somenteDigitos(cpf);
  if (d.length !== 11) return "***";
  return `***.***.***-${d.slice(9)}`;
}

/** Singular ou plural conforme a quantidade: (2, "mês", "meses") → "2 meses" */
export function plural(quantidade: number, singular: string, pluralTexto: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : pluralTexto}`;
}
