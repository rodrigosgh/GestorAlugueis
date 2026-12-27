"use server";

import { revalidatePath } from "next/cache";
import { ERRO_BANCO, falha, sucesso, type EstadoAcao } from "@/lib/acoes";
import { exigirMaster } from "@/lib/auth";
import { id } from "@/lib/esquemas";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/** Aprova, bloqueia ou reativa um dono. O banco confere de novo se é master. */
export async function definirSituacao(usuarioId: string, situacao: "ativo" | "bloqueado"): Promise<EstadoAcao> {
  const master = await exigirMaster();
  const alvo = id.safeParse(usuarioId);
  if (!alvo.success || !["ativo", "bloqueado"].includes(situacao)) return falha("Pedido inválido.");
  if (alvo.data === master.id) return falha("Você não pode alterar a própria conta.");

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("master_definir_situacao", { p_usuario: alvo.data, p_situacao: situacao });
  if (error) return falha(ERRO_BANCO);

  revalidatePath("/admin", "layout");
  return sucesso(situacao === "ativo" ? "Conta liberada." : "Conta bloqueada.");
}
