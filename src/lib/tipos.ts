/** Tipos e rótulos compartilhados entre telas e servidor. */

export const TIPOS_IMOVEL = {
  predio: "Prédio",
  condominio: "Condomínio",
  casa: "Casa",
  comercial: "Comercial",
  outro: "Outro",
} as const;

export type TipoImovel = keyof typeof TIPOS_IMOVEL;

/** Palavra usada para as unidades conforme o tipo do imóvel. */
export function termoUnidade(tipo: TipoImovel, plural = false): string {
  if (tipo === "predio" || tipo === "condominio") return plural ? "apartamentos" : "apartamento";
  if (tipo === "comercial") return plural ? "salas" : "sala";
  return plural ? "unidades" : "unidade";
}

export const FORMAS_PAGAMENTO = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  transferencia: "Transferência",
  boleto: "Boleto",
  cartao: "Cartão",
  outro: "Outro",
} as const;

export type FormaPagamento = keyof typeof FORMAS_PAGAMENTO;

export interface Extra {
  descricao: string;
  valor: number;
}
