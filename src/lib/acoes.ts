import type { z } from "zod";

/** Resultado padrão das Server Actions usadas nos formulários. */
export type EstadoAcao = {
  ok: boolean;
  mensagem?: string;
  erro?: string;
  /** Contador para o formulário saber que houve uma nova resposta. */
  vez?: number;
} | null;

export const ERRO_BANCO = "Não foi possível salvar agora. Tente novamente em instantes.";

export function falha(erro: string): EstadoAcao {
  return { ok: false, erro, vez: Date.now() };
}

export function sucesso(mensagem: string): EstadoAcao {
  return { ok: true, mensagem, vez: Date.now() };
}

/** Primeira mensagem de erro de uma validação Zod, já em português. */
export function primeiroErro(erro: z.ZodError): string {
  return erro.issues[0]?.message ?? "Confira os dados informados.";
}
