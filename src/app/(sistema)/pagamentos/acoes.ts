"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ERRO_BANCO, falha, primeiroErro, sucesso, type EstadoAcao } from "@/lib/acoes";
import { exigirUsuario } from "@/lib/auth";
import { calcularEncargos } from "@/lib/cobranca";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { obterPagamento } from "@/lib/dados/pagamentos";
import { hoje } from "@/lib/datas";
import { dataIso, id, lerValor, marcado, textoOpcional, valorMonetario } from "@/lib/esquemas";
import { formatarMoeda } from "@/lib/formatar";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { FORMAS_PAGAMENTO } from "@/lib/tipos";

/*
 * Ações de pagamento. O valor devido, a multa e os juros são sempre
 * recalculados aqui no servidor, a partir do banco e das configurações
 * do dono: o navegador só informa o que foi recebido.
 */

async function carregar(pagamentoId: string) {
  const usuario = await exigirUsuario();
  const alvo = id.safeParse(pagamentoId);
  if (!alvo.success) return null;
  const regras = await obterConfiguracao(usuario.id);
  const pagamento = await obterPagamento(usuario.id, alvo.data, regras);
  return pagamento ? { usuario, regras, pagamento } : null;
}

function atualizarTelas() {
  revalidatePath("/", "layout");
}

/** "Recebi tudo hoje": quita o valor em aberto com um toque. */
export async function receberTudo(pagamentoId: string): Promise<EstadoAcao> {
  const ctx = await carregar(pagamentoId);
  if (!ctx) return falha("Cobrança não encontrada.");
  const { usuario, regras, pagamento: p } = ctx;
  if (p.situacao === "pago") return sucesso("Este pagamento já estava registrado.");
  if (p.situacao === "dispensado") return falha("Esta cobrança foi dispensada.");

  const dataHoje = hoje();
  const encargos = p.situacao === "parcial" ? p.encargos : calcularEncargos(p.vencimento, p.valorTotal, regras, dataHoje).total;
  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("pagamentos")
    .update({
      encargos,
      valor_pago: p.valorTotal + encargos,
      pago_em: dataHoje,
      forma_pagamento: p.formaPagamento ?? "pix",
    })
    .eq("id", p.id)
    .eq("dono_id", usuario.id);
  if (error) return falha(ERRO_BANCO);

  atualizarTelas();
  return sucesso(`Pagamento de ${p.inquilino.nome.split(" ")[0]} registrado: ${formatarMoeda(p.valorTotal + encargos)}.`);
}

const esquemaRecebimento = z.object({
  valor: valorMonetario("O valor recebido").refine((v) => v > 0, "O valor recebido precisa ser maior que zero."),
  pago_em: dataIso("Informe a data do pagamento."),
  forma: z.enum(Object.keys(FORMAS_PAGAMENTO) as [keyof typeof FORMAS_PAGAMENTO], { error: "Escolha a forma de pagamento." }),
  perdoar: marcado,
  observacao: textoOpcional(500, "A observação"),
});

/** Registra um recebimento com detalhes (valor parcial, outra data, outra forma). */
export async function registrarPagamento(pagamentoId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const ctx = await carregar(pagamentoId);
  if (!ctx) return falha("Cobrança não encontrada.");
  const { usuario, regras, pagamento: p } = ctx;
  const entrada = esquemaRecebimento.safeParse({
    valor: dados.get("valor"),
    pago_em: dados.get("pago_em"),
    forma: dados.get("forma"),
    perdoar: dados.get("perdoar"),
    observacao: dados.get("observacao"),
  });
  if (!entrada.success) return falha(primeiroErro(entrada.error));
  const { valor, pago_em, forma, perdoar, observacao } = entrada.data;
  if (pago_em > hoje()) return falha("A data do pagamento não pode ser no futuro.");
  if (p.situacao === "dispensado") return falha("Esta cobrança foi dispensada.");

  const jaRecebido = p.valorPago ?? 0;
  const encargos = perdoar
    ? 0
    : p.situacao === "parcial"
      ? p.encargos
      : calcularEncargos(p.vencimento, p.valorTotal, regras, pago_em).total;

  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("pagamentos")
    .update({
      encargos,
      valor_pago: Math.round((jaRecebido + valor) * 100) / 100,
      pago_em,
      forma_pagamento: forma,
      ...(observacao ? { observacao } : {}),
    })
    .eq("id", p.id)
    .eq("dono_id", usuario.id);
  if (error) return falha(ERRO_BANCO);

  atualizarTelas();
  const falta = p.valorTotal + encargos - (jaRecebido + valor);
  return sucesso(
    falta > 0.005
      ? `Recebimento registrado. Ainda faltam ${formatarMoeda(falta)}.`
      : "Pagamento registrado. Está quitado!",
  );
}

export async function desfazerPagamento(pagamentoId: string): Promise<EstadoAcao> {
  const ctx = await carregar(pagamentoId);
  if (!ctx) return falha("Cobrança não encontrada.");
  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("pagamentos")
    .update({ valor_pago: null, pago_em: null, forma_pagamento: null, encargos: 0 })
    .eq("id", ctx.pagamento.id)
    .eq("dono_id", ctx.usuario.id);
  if (error) return falha(ERRO_BANCO);
  atualizarTelas();
  return sucesso("Pagamento desfeito. A cobrança voltou a ficar em aberto.");
}

export async function dispensarCobranca(pagamentoId: string, dispensar: boolean): Promise<EstadoAcao> {
  const ctx = await carregar(pagamentoId);
  if (!ctx) return falha("Cobrança não encontrada.");
  if (dispensar && ctx.pagamento.valorPago) return falha("Esta cobrança tem pagamento registrado. Desfaça o pagamento antes.");
  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("pagamentos")
    .update({ dispensado: dispensar })
    .eq("id", ctx.pagamento.id)
    .eq("dono_id", ctx.usuario.id);
  if (error) return falha(ERRO_BANCO);
  atualizarTelas();
  return sucesso(dispensar ? "Cobrança dispensada: não será cobrada." : "Cobrança reativada.");
}

const esquemaCobranca = z.object({
  valor_aluguel: valorMonetario("O valor do aluguel"),
  vencimento: dataIso("Informe o vencimento."),
  observacao: textoOpcional(500, "A observação"),
});

/** Ajusta a cobrança de um mês: aluguel, vencimento e cobranças extras. */
export async function editarCobranca(pagamentoId: string, _: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const ctx = await carregar(pagamentoId);
  if (!ctx) return falha("Cobrança não encontrada.");
  const entrada = esquemaCobranca.safeParse({
    valor_aluguel: dados.get("valor_aluguel"),
    vencimento: dados.get("vencimento"),
    observacao: dados.get("observacao"),
  });
  if (!entrada.success) return falha(primeiroErro(entrada.error));

  const descricoes = dados.getAll("extra_descricao").map((d) => String(d).trim());
  const valores = dados.getAll("extra_valor");
  const extras: { descricao: string; valor: number }[] = [];
  for (let i = 0; i < descricoes.length; i++) {
    const descricao = descricoes[i];
    const textoValor = String(valores[i] ?? "").trim();
    if (!descricao && !textoValor) continue;
    const valor = lerValor(textoValor);
    if (!descricao || descricao.length > 60) return falha("Cada cobrança extra precisa de uma descrição (até 60 letras).");
    if (valor == null || valor > 1_000_000) return falha(`Valor inválido em “${descricao}”.`);
    extras.push({ descricao, valor });
  }
  if (extras.length > 20) return falha("No máximo 20 cobranças extras.");

  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("pagamentos")
    .update({ ...entrada.data, extras })
    .eq("id", ctx.pagamento.id)
    .eq("dono_id", ctx.usuario.id);
  if (error) return falha(ERRO_BANCO);
  atualizarTelas();
  return sucesso("Cobrança atualizada.");
}
