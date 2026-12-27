/*
 * Geração de CSV para abrir no Excel em português: separador ";", vírgula
 * decimal e BOM UTF-8 (para acentos). Células que começam com = + - @
 * recebem um apóstrofo, evitando "injeção de fórmula" no Excel.
 */

export function celula(valor: string | number | null | undefined): string {
  if (valor == null) return "";
  let texto = typeof valor === "number" ? valor.toFixed(2).replace(".", ",") : String(valor);
  if (typeof valor === "string" && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function gerarCsv(cabecalho: string[], linhas: (string | number | null)[][]): string {
  return "﻿" + [cabecalho, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
}
