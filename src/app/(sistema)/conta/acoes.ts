"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ERRO_BANCO, falha, primeiroErro, sucesso, type EstadoAcao } from "@/lib/acoes";
import { exigirUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";

const esquemaNome = z
  .string()
  .trim()
  .min(2, "Informe seu nome.")
  .max(80, "O nome pode ter no máximo 80 caracteres.");

export async function salvarNome(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const nome = esquemaNome.safeParse(dados.get("nome"));
  if (!nome.success) return falha(primeiroErro(nome.error));

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("perfis").update({ nome: nome.data }).eq("id", usuario.id);
  if (error) return falha(ERRO_BANCO);

  revalidatePath("/", "layout");
  return sucesso("Nome atualizado.");
}
