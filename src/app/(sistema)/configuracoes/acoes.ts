"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ERRO_BANCO, falha, primeiroErro, sucesso, type EstadoAcao } from "@/lib/acoes";
import { exigirUsuario } from "@/lib/auth";
import { lerValor, marcado, textoOpcional } from "@/lib/esquemas";
import { criarClienteServidor } from "@/lib/supabase/servidor";

const percentual = (rotulo: string, maximo: number) =>
  z.preprocess(
    (v) => lerValor(typeof v === "string" ? v.replace("%", "") : v),
    z.number({ error: `${rotulo}: informe um número.` }).min(0, `${rotulo} não pode ser negativo.`)
      .max(maximo, `${rotulo}: no máximo ${maximo}%.`),
  );

const inteiro = (rotulo: string, minimo: number, maximo: number) =>
  z.coerce.number({ error: `${rotulo}: informe um número.` }).int(`${rotulo}: use um número inteiro.`)
    .min(minimo, `${rotulo}: de ${minimo} a ${maximo}.`).max(maximo, `${rotulo}: de ${minimo} a ${maximo}.`);

const esquema = z.object({
  cobrar_multa: marcado,
  multa_percentual: percentual("Multa", 20),
  cobrar_juros: marcado,
  juros_mensal_percentual: percentual("Juros", 10),
  dias_carencia: inteiro("Carência", 0, 30),
  aviso_atraso: marcado,
  aviso_vencimento: marcado,
  aviso_vencimento_dias: inteiro("Dias antes do vencimento", 1, 15),
  aviso_fim_contrato: marcado,
  aviso_fim_contrato_dias: inteiro("Dias antes do fim do contrato", 7, 180),
  aviso_aniversario: marcado,
  aviso_reajuste: marcado,
  aviso_reajuste_meses: inteiro("Meses sem reajuste", 6, 36),
  aviso_vago: marcado,
  aviso_vago_dias: inteiro("Dias vago", 7, 365),
  aviso_cadastro_incompleto: marcado,
  mensagem_cobranca: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : v),
    z.string().min(10, "Escreva a mensagem de cobrança.").max(1000, "A mensagem pode ter até 1000 caracteres."),
  ),
  chave_pix: textoOpcional(120, "A chave Pix"),
});

export async function salvarConfiguracao(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const entrada = esquema.safeParse(Object.fromEntries(Object.keys(esquema.shape).map((c) => [c, dados.get(c)])));
  if (!entrada.success) return falha(primeiroErro(entrada.error));

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("configuracoes").update(entrada.data).eq("dono_id", usuario.id);
  if (error) return falha(ERRO_BANCO);

  revalidatePath("/", "layout");
  return sucesso("Configurações salvas.");
}
