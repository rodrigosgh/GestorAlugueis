"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ERRO_BANCO, falha, primeiroErro, sucesso, type EstadoAcao } from "@/lib/acoes";
import { exigirUsuario } from "@/lib/auth";
import {
  diaVencimento,
  id,
  textoObrigatorio,
  textoOpcional,
  valorMonetario,
} from "@/lib/esquemas";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { TIPOS_IMOVEL } from "@/lib/tipos";

/*
 * Ações de imóveis, cobranças extras e unidades. Cada ação:
 * 1. confere no servidor se há um dono logado e com conta ativa;
 * 2. valida toda a entrada (nunca confia no navegador);
 * 3. grava filtrando pelo dono. O banco (RLS) aplica as regras de novo.
 */

const esquemaImovel = z.object({
  nome: textoObrigatorio(100, "Dê um nome ao imóvel (ex.: Edifício Primavera)."),
  tipo: z.enum(Object.keys(TIPOS_IMOVEL) as [keyof typeof TIPOS_IMOVEL], { error: "Escolha o tipo do imóvel." }),
  endereco: textoOpcional(200, "O endereço"),
  cidade: textoOpcional(80, "A cidade"),
  observacoes: textoOpcional(2000, "As observações"),
});

function lerImovel(dados: FormData) {
  return esquemaImovel.safeParse({
    nome: dados.get("nome"),
    tipo: dados.get("tipo"),
    endereco: dados.get("endereco"),
    cidade: dados.get("cidade"),
    observacoes: dados.get("observacoes"),
  });
}

export async function criarImovel(_: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  await exigirUsuario();
  const imovel = lerImovel(dados);
  if (!imovel.success) return falha(primeiroErro(imovel.error));

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("imoveis").insert(imovel.data).select("id").single();
  if (error || !data) return falha(ERRO_BANCO);

  revalidatePath("/imoveis");
  redirect(`/imoveis/${data.id}?novo=1`);
}

export async function editarImovel(imovelId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(imovelId);
  const imovel = lerImovel(dados);
  if (!alvo.success) return falha("Imóvel inválido.");
  if (!imovel.success) return falha(primeiroErro(imovel.error));

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("imoveis")
    .update(imovel.data)
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .select("id");
  if (error || !data?.length) return falha(ERRO_BANCO);

  revalidatePath("/imoveis", "layout");
  redirect(`/imoveis/${alvo.data}`);
}

export async function arquivarImovel(imovelId: string, arquivar: boolean): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(imovelId);
  if (!alvo.success) return falha("Imóvel inválido.");

  const supabase = await criarClienteServidor();
  if (arquivar) {
    const { count } = await supabase
      .from("contratos")
      .select("id, unidades!inner(imovel_id)", { count: "exact", head: true })
      .eq("dono_id", usuario.id)
      .eq("unidades.imovel_id", alvo.data)
      .is("encerrado_em", null);
    if (count) return falha("Este imóvel ainda tem contratos ativos. Encerre os contratos antes de arquivar.");
  }
  const { error } = await supabase
    .from("imoveis")
    .update({ arquivado: arquivar })
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id);
  if (error) return falha(ERRO_BANCO);

  revalidatePath("/imoveis", "layout");
  return sucesso(arquivar ? "Imóvel arquivado." : "Imóvel reativado.");
}

export async function excluirImovel(imovelId: string): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(imovelId);
  if (!alvo.success) return falha("Imóvel inválido.");

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("imoveis").delete().eq("id", alvo.data).eq("dono_id", usuario.id);
  if (error) {
    return falha(
      error.code === "23503"
        ? "Este imóvel tem contratos registrados e não pode ser excluído. Você pode arquivá-lo."
        : ERRO_BANCO,
    );
  }
  revalidatePath("/imoveis", "layout");
  redirect("/imoveis");
}

// ---------------------------------------------------------------------
// Cobranças extras (condomínio, água, IPTU...)
// ---------------------------------------------------------------------
const esquemaExtra = z.object({
  descricao: textoObrigatorio(60, "Descreva a cobrança (ex.: Condomínio)."),
  valor: valorMonetario("O valor"),
});

export async function adicionarExtra(imovelId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(imovelId);
  const extra = esquemaExtra.safeParse({ descricao: dados.get("descricao"), valor: dados.get("valor") });
  if (!alvo.success) return falha("Imóvel inválido.");
  if (!extra.success) return falha(primeiroErro(extra.error));

  const supabase = await criarClienteServidor();
  const { count } = await supabase
    .from("imovel_extras")
    .select("id", { count: "exact", head: true })
    .eq("imovel_id", alvo.data)
    .eq("dono_id", usuario.id);
  if ((count ?? 0) >= 20) return falha("Limite de 20 cobranças extras por imóvel.");

  const { error } = await supabase.from("imovel_extras").insert({ imovel_id: alvo.data, ...extra.data });
  if (error) return falha(ERRO_BANCO);

  revalidatePath(`/imoveis/${alvo.data}`);
  return sucesso(`“${extra.data.descricao}” adicionado. Vale a partir das próximas cobranças.`);
}

export async function editarExtra(extraId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(extraId);
  const extra = esquemaExtra.safeParse({ descricao: dados.get("descricao"), valor: dados.get("valor") });
  if (!alvo.success) return falha("Cobrança inválida.");
  if (!extra.success) return falha(primeiroErro(extra.error));

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("imovel_extras")
    .update({ ...extra.data, ativo: dados.get("ativo") === "on" })
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .select("imovel_id");
  if (error || !data?.length) return falha(ERRO_BANCO);

  revalidatePath(`/imoveis/${data[0].imovel_id}`);
  return sucesso("Cobrança atualizada.");
}

export async function excluirExtra(extraId: string): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(extraId);
  if (!alvo.success) return falha("Cobrança inválida.");

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("imovel_extras")
    .delete()
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .select("imovel_id");
  if (error || !data?.length) return falha(ERRO_BANCO);

  revalidatePath(`/imoveis/${data[0].imovel_id}`);
  return sucesso("Cobrança removida.");
}

// ---------------------------------------------------------------------
// Unidades (apartamentos)
// ---------------------------------------------------------------------
const esquemaUnidade = z.object({
  identificacao: textoObrigatorio(40, "Informe a identificação (ex.: Apto 101)."),
  valor_aluguel: valorMonetario("O valor do aluguel"),
  dia_vencimento: diaVencimento,
  observacoes: textoOpcional(2000, "As observações"),
});

function lerUnidade(dados: FormData) {
  return esquemaUnidade.safeParse({
    identificacao: dados.get("identificacao"),
    valor_aluguel: dados.get("valor_aluguel"),
    dia_vencimento: dados.get("dia_vencimento"),
    observacoes: dados.get("observacoes"),
  });
}

const ERRO_DUPLICADA = "Já existe uma unidade com essa identificação neste imóvel.";

export async function criarUnidade(imovelId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  await exigirUsuario();
  const alvo = id.safeParse(imovelId);
  const unidade = lerUnidade(dados);
  if (!alvo.success) return falha("Imóvel inválido.");
  if (!unidade.success) return falha(primeiroErro(unidade.error));

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("unidades").insert({ imovel_id: alvo.data, ...unidade.data });
  if (error) return falha(error.code === "23505" ? ERRO_DUPLICADA : ERRO_BANCO);

  revalidatePath(`/imoveis/${alvo.data}`);
  revalidatePath("/imoveis");
  if (dados.get("continuar") === "1") {
    return sucesso(`“${unidade.data.identificacao}” cadastrado. Pode cadastrar o próximo.`);
  }
  redirect(`/imoveis/${alvo.data}`);
}

const esquemaLote = z
  .object({
    prefixo: textoOpcional(20, "O prefixo"),
    inicio: z.coerce.number({ error: "Informe o número inicial." }).int().min(0).max(99999),
    fim: z.coerce.number({ error: "Informe o número final." }).int().min(0).max(99999),
    valor_aluguel: valorMonetario("O valor do aluguel"),
    dia_vencimento: diaVencimento,
  })
  .refine((l) => l.fim >= l.inicio, { message: "O número final precisa ser maior que o inicial." })
  .refine((l) => l.fim - l.inicio < 100, { message: "Cadastre no máximo 100 de uma vez." });

/** Cadastra vários apartamentos de uma vez (ex.: Apto 101 a Apto 110). */
export async function criarUnidadesEmLote(imovelId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  await exigirUsuario();
  const alvo = id.safeParse(imovelId);
  const lote = esquemaLote.safeParse({
    prefixo: dados.get("prefixo"),
    inicio: dados.get("inicio"),
    fim: dados.get("fim"),
    valor_aluguel: dados.get("valor_aluguel"),
    dia_vencimento: dados.get("dia_vencimento"),
  });
  if (!alvo.success) return falha("Imóvel inválido.");
  if (!lote.success) return falha(primeiroErro(lote.error));

  const { prefixo, inicio, fim, valor_aluguel, dia_vencimento } = lote.data;
  const linhas = Array.from({ length: fim - inicio + 1 }, (_, i) => ({
    imovel_id: alvo.data,
    identificacao: `${prefixo ? `${prefixo} ` : ""}${inicio + i}`,
    valor_aluguel,
    dia_vencimento,
  }));

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("unidades").insert(linhas);
  if (error) {
    return falha(error.code === "23505" ? "Algum desses números já está cadastrado neste imóvel." : ERRO_BANCO);
  }
  revalidatePath(`/imoveis/${alvo.data}`);
  revalidatePath("/imoveis");
  redirect(`/imoveis/${alvo.data}`);
}

export async function editarUnidade(unidadeId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(unidadeId);
  const unidade = lerUnidade(dados);
  if (!alvo.success) return falha("Unidade inválida.");
  if (!unidade.success) return falha(primeiroErro(unidade.error));

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("unidades")
    .update(unidade.data)
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .select("id");
  if (error || !data?.length) return falha(error?.code === "23505" ? ERRO_DUPLICADA : ERRO_BANCO);

  revalidatePath("/imoveis", "layout");
  revalidatePath(`/unidades/${alvo.data}`);
  redirect(`/unidades/${alvo.data}`);
}

export async function excluirUnidade(unidadeId: string): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(unidadeId);
  if (!alvo.success) return falha("Unidade inválida.");

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("unidades")
    .delete()
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id)
    .select("imovel_id");
  if (error) {
    return falha(
      error.code === "23503"
        ? "Esta unidade tem contratos registrados e não pode ser excluída. Você pode arquivá-la."
        : ERRO_BANCO,
    );
  }
  if (!data?.length) return falha(ERRO_BANCO);
  revalidatePath("/imoveis", "layout");
  redirect(`/imoveis/${data[0].imovel_id}`);
}

export async function arquivarUnidade(unidadeId: string, arquivar: boolean): Promise<EstadoAcao> {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(unidadeId);
  if (!alvo.success) return falha("Unidade inválida.");

  const supabase = await criarClienteServidor();
  if (arquivar) {
    const { count } = await supabase
      .from("contratos")
      .select("id", { count: "exact", head: true })
      .eq("unidade_id", alvo.data)
      .is("encerrado_em", null);
    if (count) return falha("Esta unidade tem um contrato ativo. Encerre o contrato antes de arquivar.");
  }
  const { error } = await supabase
    .from("unidades")
    .update({ arquivada: arquivar })
    .eq("id", alvo.data)
    .eq("dono_id", usuario.id);
  if (error) return falha(error.code === "23505" ? ERRO_DUPLICADA : ERRO_BANCO);

  revalidatePath("/imoveis", "layout");
  revalidatePath(`/unidades/${alvo.data}`);
  return sucesso(arquivar ? "Unidade arquivada." : "Unidade reativada.");
}
