"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ERRO_BANCO, falha, primeiroErro, sucesso, type EstadoAcao } from "@/lib/acoes";
import { exigirUsuario } from "@/lib/auth";
import { cifrar, indiceCpf } from "@/lib/cripto";
import { hoje, inicioDoMes } from "@/lib/datas";
import {
  cpfValido,
  dataIso,
  dataOpcional,
  diaVencimento,
  id,
  telefoneOpcional,
  textoObrigatorio,
  textoOpcional,
  valorMonetario,
  valorOpcional,
} from "@/lib/esquemas";
import { somenteDigitos } from "@/lib/formatar";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/*
 * Ações de inquilinos e contratos. Mesmo padrão das demais: confere o
 * dono no servidor, valida tudo e grava filtrando pelo dono (o RLS do
 * banco confere de novo). CPF e RG são cifrados antes de sair daqui.
 */

const esquemaInquilino = z.object({
  nome: textoObrigatorio(120, "Informe o nome do inquilino."),
  cpf: z.preprocess(
    (v) => (typeof v === "string" && somenteDigitos(v) ? somenteDigitos(v) : null),
    z.string().refine(cpfValido, "CPF inválido. Confira os números.").nullable(),
  ),
  rg: textoOpcional(20, "O RG"),
  telefone: telefoneOpcional("Telefone"),
  email: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim().toLowerCase() : null),
    z.email("E-mail inválido.").max(254).nullable(),
  ),
  contato_emergencia_nome: textoOpcional(120, "O nome do contato"),
  contato_emergencia_telefone: telefoneOpcional("Telefone do contato de emergência"),
  observacoes: textoOpcional(2000, "As observações"),
});

function lerInquilino(dados: FormData) {
  const resultado = esquemaInquilino.safeParse({
    nome: dados.get("nome"),
    cpf: dados.get("cpf"),
    rg: dados.get("rg"),
    telefone: dados.get("telefone"),
    email: dados.get("email"),
    contato_emergencia_nome: dados.get("contato_emergencia_nome"),
    contato_emergencia_telefone: dados.get("contato_emergencia_telefone"),
    observacoes: dados.get("observacoes"),
  });
  if (!resultado.success) return resultado;
  const { cpf, rg, ...resto } = resultado.data;
  return {
    success: true as const,
    data: {
      ...resto,
      cpf_cifrado: cpf ? cifrar(cpf) : null,
      cpf_indice: cpf ? indiceCpf(cpf) : null,
      cpf_final: cpf ? cpf.slice(9) : null,
      rg_cifrado: rg ? cifrar(rg) : null,
    },
  };
}

const ERRO_CPF_DUPLICADO = "Já existe um inquilino com este CPF.";

export async function criarInquilino(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  await exigirUsuario();
  const inquilino = lerInquilino(dados);
  if (!inquilino.success) return falha(primeiroErro(inquilino.error));

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("inquilinos").insert(inquilino.data).select("id").single();
  if (error || !data) return falha(error?.code === "23505" ? ERRO_CPF_DUPLICADO : ERRO_BANCO);

  revalidatePath("/inquilinos");
  redirect(`/inquilinos/${data.id}`);
}

export async function editarInquilino(inquilinoId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(inquilinoId);
  const inquilino = lerInquilino(dados);
  if (!alvo.success) return falha("Inquilino inválido.");
  if (!inquilino.success) return falha(primeiroErro(inquilino.error));

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("inquilinos")
    .update(inquilino.data)
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .select("id");
  if (error || !data?.length) return falha(error?.code === "23505" ? ERRO_CPF_DUPLICADO : ERRO_BANCO);

  revalidatePath("/inquilinos", "layout");
  redirect(`/inquilinos/${alvo.data}`);
}

export async function arquivarInquilino(inquilinoId: string, arquivar: boolean): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(inquilinoId);
  if (!alvo.success) return falha("Inquilino inválido.");

  const supabase = await criarClienteServidor();
  if (arquivar) {
    const { count } = await supabase
      .from("contratos")
      .select("id", { count: "exact", head: true })
      .eq("inquilino_id", alvo.data)
      .is("encerrado_em", null);
    if (count) return falha("Este inquilino tem contrato ativo. Encerre o contrato antes de arquivar.");
  }
  const { error } = await supabase
    .from("inquilinos")
    .update({ arquivado: arquivar })
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id);
  if (error) return falha(ERRO_BANCO);

  revalidatePath("/inquilinos", "layout");
  return sucesso(arquivar ? "Inquilino arquivado." : "Inquilino reativado.");
}

export async function excluirInquilino(inquilinoId: string): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(inquilinoId);
  if (!alvo.success) return falha("Inquilino inválido.");

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("inquilinos").delete().eq("id", alvo.data).eq("dono_id", usuario.id);
  if (error) {
    return falha(
      error.code === "23503"
        ? "Este inquilino tem contratos registrados e não pode ser excluído. Você pode arquivá-lo."
        : ERRO_BANCO,
    );
  }
  revalidatePath("/inquilinos", "layout");
  redirect("/inquilinos");
}

// ---------------------------------------------------------------------
// Contratos
// ---------------------------------------------------------------------
const esquemaContrato = z
  .object({
    data_inicio: dataIso("Informe a data de entrada."),
    data_fim: dataOpcional,
    valor_aluguel: valorMonetario("O valor do aluguel"),
    dia_vencimento: diaVencimento,
    caucao: valorOpcional("A caução", 10_000_000),
    observacoes: textoOpcional(2000, "As observações"),
  })
  .refine((c) => !c.data_fim || c.data_fim >= c.data_inicio, {
    message: "O fim do contrato precisa ser depois da entrada.",
  });

function lerContrato(dados: FormData) {
  return esquemaContrato.safeParse({
    data_inicio: dados.get("data_inicio"),
    data_fim: dados.get("data_fim"),
    valor_aluguel: dados.get("valor_aluguel"),
    dia_vencimento: dados.get("dia_vencimento"),
    caucao: dados.get("caucao"),
    observacoes: dados.get("observacoes"),
  });
}

/** Desde quando o sistema controla os pagamentos (evita "atrasados" antigos). */
function calcularControleDesde(dataInicio: string, opcao: FormDataEntryValue | null) {
  if (opcao === "inicio") return dataInicio;
  const mesAtual = inicioDoMes(hoje());
  return dataInicio > mesAtual ? dataInicio : mesAtual;
}

/** Aluga uma unidade: cria o inquilino (se for novo) e o contrato. */
export async function alugarUnidade(unidadeId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const unidade = id.safeParse(unidadeId);
  if (!unidade.success) return falha("Unidade inválida.");
  const contrato = lerContrato(dados);
  if (!contrato.success) return falha(primeiroErro(contrato.error));

  const supabase = await criarClienteServidor();
  const novo = dados.get("modo") !== "existente";
  let inquilinoId: string;

  if (novo) {
    const inquilino = lerInquilino(dados);
    if (!inquilino.success) return falha(primeiroErro(inquilino.error));
    const { data, error } = await supabase.from("inquilinos").insert(inquilino.data).select("id").single();
    if (error || !data) return falha(error?.code === "23505" ? `${ERRO_CPF_DUPLICADO} Escolha “Inquilino já cadastrado”.` : ERRO_BANCO);
    inquilinoId = data.id;
  } else {
    const existente = id.safeParse(dados.get("inquilino_id"));
    if (!existente.success) return falha("Escolha o inquilino.");
    inquilinoId = existente.data;
  }

  const { error } = await supabase.from("contratos").insert({
    unidade_id: unidade.data,
    inquilino_id: inquilinoId,
    ...contrato.data,
    controle_desde: calcularControleDesde(contrato.data.data_inicio, dados.get("controle")),
  });

  if (error) {
    // Desfaz o inquilino recém-criado para não deixar cadastro solto.
    if (novo) await supabase.from("inquilinos").delete().eq("id", inquilinoId).eq("dono_id", usuario.id);
    return falha(error.code === "23505" ? "Esta unidade já tem um contrato ativo." : ERRO_BANCO);
  }

  await supabase.rpc("gerar_pagamentos");
  revalidatePath("/", "layout");
  redirect(`/unidades/${unidade.data}?alugado=1`);
}

const esquemaEdicaoContrato = z
  .object({
    data_inicio: dataIso("Informe a data de entrada."),
    data_fim: dataOpcional,
    dia_vencimento: diaVencimento,
    caucao: valorOpcional("A caução", 10_000_000),
    observacoes: textoOpcional(2000, "As observações"),
  })
  .refine((c) => !c.data_fim || c.data_fim >= c.data_inicio, {
    message: "O fim do contrato precisa ser depois da entrada.",
  });

export async function editarContrato(contratoId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(contratoId);
  const contrato = esquemaEdicaoContrato.safeParse({
    data_inicio: dados.get("data_inicio"),
    data_fim: dados.get("data_fim"),
    dia_vencimento: dados.get("dia_vencimento"),
    caucao: dados.get("caucao"),
    observacoes: dados.get("observacoes"),
  });
  if (!alvo.success) return falha("Contrato inválido.");
  if (!contrato.success) return falha(primeiroErro(contrato.error));

  const supabase = await criarClienteServidor();
  const { data: atual } = await supabase
    .from("contratos")
    .select("controle_desde, unidade_id")
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .maybeSingle();
  if (!atual) return falha("Contrato não encontrado.");

  const inicioMes = inicioDoMes(contrato.data.data_inicio);
  const { error } = await supabase
    .from("contratos")
    .update({
      ...contrato.data,
      // O controle não pode começar antes do mês de entrada.
      controle_desde: atual.controle_desde < inicioMes ? contrato.data.data_inicio : atual.controle_desde,
    })
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id);
  if (error) return falha(ERRO_BANCO);

  revalidatePath("/", "layout");
  redirect(`/unidades/${atual.unidade_id}`);
}

export async function encerrarContrato(contratoId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(contratoId);
  const saida = dataIso("Informe a data de saída.").safeParse(dados.get("encerrado_em"));
  if (!alvo.success) return falha("Contrato inválido.");
  if (!saida.success) return falha(primeiroErro(saida.error));

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("contratos")
    .update({ encerrado_em: saida.data })
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .is("encerrado_em", null)
    .select("unidade_id");
  if (error) {
    return falha(error.code === "23514" ? "A data de saída não pode ser antes da entrada." : ERRO_BANCO);
  }
  if (!data?.length) return falha("Contrato não encontrado ou já encerrado.");

  // Cobranças em aberto que vencem depois da saída deixam de valer.
  await supabase
    .from("pagamentos")
    .update({ dispensado: true, observacao: "Contrato encerrado antes do vencimento." })
    .eq("contrato_id", alvo.data)
    .eq("dono_id", usuario.id)
    .gt("vencimento", saida.data)
    .is("valor_pago", null);

  revalidatePath("/", "layout");
  return sucesso("Contrato encerrado. A unidade agora aparece como vaga.");
}

export async function excluirContrato(contratoId: string): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(contratoId);
  if (!alvo.success) return falha("Contrato inválido.");

  const supabase = await criarClienteServidor();
  const { count } = await supabase
    .from("pagamentos")
    .select("id", { count: "exact", head: true })
    .eq("contrato_id", alvo.data)
    .not("valor_pago", "is", null);
  if (count) {
    return falha("Este contrato já tem pagamentos registrados. Para manter o histórico, encerre em vez de excluir.");
  }

  const { data, error } = await supabase
    .from("contratos")
    .delete()
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .select("unidade_id");
  if (error || !data?.length) return falha(ERRO_BANCO);

  revalidatePath("/", "layout");
  redirect(`/unidades/${data[0].unidade_id}`);
}

const esquemaReajuste = z.object({
  data: dataIso("Informe a data do reajuste."),
  valor_novo: valorMonetario("O novo valor"),
  observacao: textoOpcional(500, "A observação"),
});

export async function registrarReajuste(contratoId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  await exigirUsuario();
  const alvo = id.safeParse(contratoId);
  const reajuste = esquemaReajuste.safeParse({
    data: dados.get("data"),
    valor_novo: dados.get("valor_novo"),
    observacao: dados.get("observacao"),
  });
  if (!alvo.success) return falha("Contrato inválido.");
  if (!reajuste.success) return falha(primeiroErro(reajuste.error));

  const supabase = await criarClienteServidor();
  // valor_anterior é preenchido pelo banco com o valor atual do contrato.
  const { error } = await supabase
    .from("reajustes")
    .insert({ contrato_id: alvo.data, valor_anterior: 0, ...reajuste.data });
  if (error) return falha(ERRO_BANCO);

  revalidatePath("/", "layout");
  return sucesso("Reajuste registrado. As próximas cobranças já usam o novo valor.");
}
