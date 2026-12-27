import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { Alerta, CabecalhoPagina, Cartao, LinkBotao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterUnidade } from "@/lib/dados/imoveis";
import { formatarMoeda } from "@/lib/formatar";
import { arquivarUnidade, excluirUnidade } from "../../imoveis/acoes";

export const metadata: Metadata = { title: "Unidade" };

export default async function PaginaUnidade({ params }: PageProps<"/unidades/[id]">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const unidade = await obterUnidade(usuario.id, id).catch(() => null);
  if (!unidade) notFound();

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo={unidade.identificacao}
        descricao={`${unidade.imovel.nome} · aluguel de referência ${formatarMoeda(unidade.valorAluguel)} · vence dia ${unidade.diaVencimento}`}
        voltar={{ href: `/imoveis/${unidade.imovel.id}`, texto: unidade.imovel.nome }}
        acao={
          <LinkBotao href={`/unidades/${unidade.id}/editar`} variante="secundario">
            <Pencil aria-hidden className="size-5" />
            Editar
          </LinkBotao>
        }
      />

      {unidade.arquivada && <Alerta tipo="atencao" titulo="Unidade arquivada" />}
      {unidade.observacoes && <Cartao className="whitespace-pre-line text-suave">{unidade.observacoes}</Cartao>}

      <Cartao className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Outras opções</h2>
        <div className="flex flex-wrap gap-3">
          <BotaoConfirmar
            acao={arquivarUnidade.bind(null, unidade.id, !unidade.arquivada)}
            pergunta={unidade.arquivada ? "Reativar esta unidade?" : "Arquivar esta unidade? O histórico continua guardado."}
            textoConfirmar={unidade.arquivada ? "Sim, reativar" : "Sim, arquivar"}
            varianteConfirmar="primario"
          >
            {unidade.arquivada ? <ArchiveRestore aria-hidden className="size-5" /> : <Archive aria-hidden className="size-5" />}
            {unidade.arquivada ? "Reativar" : "Arquivar"}
          </BotaoConfirmar>
          <BotaoConfirmar
            acao={excluirUnidade.bind(null, unidade.id)}
            pergunta={`Excluir “${unidade.identificacao}”? Isso não pode ser desfeito.`}
            textoConfirmar="Sim, excluir"
            variante="discreto"
          >
            <Trash2 aria-hidden className="size-5" />
            Excluir
          </BotaoConfirmar>
        </div>
      </Cartao>
    </div>
  );
}
