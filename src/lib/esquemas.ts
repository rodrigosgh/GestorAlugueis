import { z } from "zod";
import { somenteDigitos } from "./formatar";

/*
 * Validação de tudo o que chega dos formulários. Nunca confiar no
 * navegador: cada Server Action valida de novo com estes esquemas.
 */

/** Converte "1.500,50", "1500,50", "1500.50" ou "R$ 1.500" em número. */
export function lerValor(texto: unknown): number | null {
  if (typeof texto === "number") return Number.isFinite(texto) ? texto : null;
  if (typeof texto !== "string") return null;
  let limpo = texto.replace(/[R$\s]/g, "");
  if (!limpo) return null;
  if (limpo.includes(",")) limpo = limpo.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) limpo = limpo.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  return Number(limpo);
}

export const valorMonetario = (rotulo: string) =>
  z.preprocess(
    (v) => lerValor(v),
    z
      .number({ error: `Informe ${rotulo.toLowerCase()} (ex.: 1.500,00).` })
      .min(0, `${rotulo} não pode ser negativo.`)
      .max(1_000_000, `${rotulo}: valor muito alto.`),
  );

/** Valor em dinheiro opcional: vazio vira null. */
export const valorOpcional = (rotulo: string, maximo = 1_000_000) =>
  z.preprocess(
    (v) => (v === "" || v == null ? null : (lerValor(v) ?? Number.NaN)),
    z
      .number({ error: `${rotulo}: valor inválido (ex.: 1.500,00).` })
      .min(0, `${rotulo} não pode ser negativo.`)
      .max(maximo, `${rotulo}: valor muito alto.`)
      .nullable(),
  );

/** Texto opcional: vazio vira null. */
export const textoOpcional = (maximo: number, rotulo = "O texto") =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim() : null),
    z.string().max(maximo, `${rotulo} pode ter no máximo ${maximo} caracteres.`).nullable(),
  );

export const textoObrigatorio = (maximo: number, mensagem: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : v),
    z.string({ error: mensagem }).min(1, mensagem).max(maximo, `Máximo de ${maximo} caracteres.`),
  );

export const id = z.uuid({ error: "Registro inválido." });

export const diaVencimento = z.coerce
  .number({ error: "Informe o dia do vencimento." })
  .int("Informe o dia do vencimento.")
  .min(1, "O dia do vencimento vai de 1 a 31.")
  .max(31, "O dia do vencimento vai de 1 a 31.");

/** Caixa de seleção HTML: "on" quando marcada, ausente quando não. */
export const marcado = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const dataIso = (mensagem: string) =>
  z.string({ error: mensagem }).regex(/^\d{4}-\d{2}-\d{2}$/, mensagem);

export const dataOpcional = z.preprocess(
  (v) => (typeof v === "string" && v ? v : null),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.").nullable(),
);

export const telefoneOpcional = (rotulo = "Telefone") =>
  z.preprocess(
    (v) => (typeof v === "string" && somenteDigitos(v) ? somenteDigitos(v) : null),
    z
      .string()
      .regex(/^\d{10,13}$/, `${rotulo}: informe com DDD (ex.: 11 98888-7777).`)
      .nullable(),
  );

/** Valida CPF pelos dígitos verificadores. */
export function cpfValido(cpf: string): boolean {
  const d = somenteDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const tamanho of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(d[i]) * (tamanho + 1 - i);
    const digito = ((soma * 10) % 11) % 10;
    if (digito !== Number(d[tamanho])) return false;
  }
  return true;
}
