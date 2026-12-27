import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "./supabase/servidor";

export type SituacaoConta = "pendente" | "ativo" | "bloqueado";

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  situacao: SituacaoConta;
  /** Conta master: visão administrativa de todos os donos. */
  master: boolean;
  /** Tem 2FA ativado, mas a sessão ainda não informou o código. */
  precisa2fa: boolean;
}

interface LinhaAcesso {
  id: string;
  nome: string;
  email: string;
  situacao: SituacaoConta;
  master: boolean;
  precisa_2fa: boolean;
}

/**
 * Usuário logado, com a sessão validada no servidor.
 * Retorna null se não houver sessão válida ou perfil.
 */
export const obterUsuario = cache(async (): Promise<Usuario | null> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return null;

  const { data: linha } = await supabase.rpc("meu_acesso").maybeSingle<LinhaAcesso>();
  if (!linha || linha.id !== data.claims.sub) return null;

  return {
    id: linha.id,
    nome: linha.nome,
    email: linha.email,
    situacao: linha.situacao,
    master: linha.master === true,
    precisa2fa: linha.precisa_2fa === true,
  };
});

/** Usuário com conta aprovada e sessão completa (2FA, se ativado). */
export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await obterUsuario();
  if (!usuario) redirect("/login");
  if (usuario.precisa2fa) redirect("/login?etapa=codigo");
  if (usuario.situacao !== "ativo") redirect("/aguardando");
  return usuario;
}

/** Somente a conta master. O banco confere de novo em cada função. */
export async function exigirMaster(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (!usuario.master) redirect("/painel");
  return usuario;
}
