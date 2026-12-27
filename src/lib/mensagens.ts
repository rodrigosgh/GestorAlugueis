import { montarMensagem } from "./cobranca";
import { linkWhatsapp } from "./contato";
import type { Configuracao } from "./dados/configuracoes";
import type { Pagamento } from "./dados/pagamentos";
import { formatarData, formatarMoeda, nomeDoMes } from "./formatar";

/** Link do WhatsApp com a mensagem de cobrança pronta, ou null sem telefone. */
export function linkDeCobranca(p: Pagamento, config: Pick<Configuracao, "mensagem_cobranca" | "chave_pix">): string | null {
  if (!p.inquilino.telefone) return null;
  const mensagem = montarMensagem(config.mensagem_cobranca, {
    nome: p.inquilino.nome,
    mes: `${nomeDoMes(p.competencia).toLowerCase()}/${p.competencia.slice(0, 4)}`,
    imovel: p.imovel.nome,
    unidade: p.unidade.identificacao,
    valor: formatarMoeda(p.emAberto || p.valorTotal),
    vencimento: formatarData(p.vencimento),
    pix: config.chave_pix,
  });
  return linkWhatsapp(p.inquilino.telefone, mensagem);
}
