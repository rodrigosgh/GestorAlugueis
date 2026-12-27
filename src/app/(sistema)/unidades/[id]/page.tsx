import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Archive, ArchiveRestore, DoorOpen, KeyRound, Pencil, Trash2 } from "lucide-react";
import { Anexos } from "@/components/Anexos";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { CartaoContrato } from "@/components/CartaoContrato";
import { LinhaPagamento } from "@/components/LinhaPagamento";
import { Alerta, CabecalhoPagina, Cartao, LinkBotao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { obterUnidade } from "@/lib/dados/imoveis";
import { contratosDaUnidade, reajustesDoContrato } from "@/lib/dados/inquilinos";
import { gerarCobrancas, pagamentosDoContrato } from "@/lib/dados/pagamentos";
import { hoje, tempoDecorrido } from "@/lib/datas";
import { formatarData, formatarMoeda } from "@/lib/formatar";
import { paraLinha } from "@/lib/linhas";
import { arquivarUnidade, excluirUnidade } from "../../imoveis/acoes";

export const metadata: Metadata = { title: "Unidade" };

export default async function PaginaUnidade({ params, searchParams }: PageProps<"/unidades/[id]">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const { alugado } = await searchParams;
  const unidade = await obterUnidade(usuario.id, id).catch(() => null);
  if (!unidade) notFound();

  const [contratos, configuracao] = await Promise.all([
    contratosDaUnidade(usuario.id, id),
    obterConfiguracao(usuario.id),
  ]);
  const ativo = contratos.find((c) => !c.encerradoEm);
  const anteriores = contratos.filter((c) => c.encerradoEm);
  if (ativo) await gerarCobrancas();
  const [reajustes, pagamentos] = ativo
    ? await Promise.all([
        reajustesDoContrato(usuario.id, ativo.id),
        pagamentosDoContrato(usuario.id, ativo.id, configuracao, 12),
      ])
    : [[], []];
  const dataHoje = hoje();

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

      {alugado === "1" && (
        <Alerta tipo="sucesso" titulo="Contrato registrado!">
          As cobranças mensais já aparecem em Pagamentos.
        </Alerta>
      )}
      {unidade.arquivada && <Alerta tipo="atencao" titulo="Unidade arquivada" />}
      {unidade.observacoes && <Cartao className="whitespace-pre-line text-suave">{unidade.observacoes}</Cartao>}

      {ativo ? (
        <CartaoContrato contrato={ativo} reajustes={reajustes} mesesAvisoReajuste={configuracao.aviso_reajuste_meses} />
      ) : (
        !unidade.arquivada && (
          <Cartao className="flex flex-col items-center gap-3 border-2 border-dashed py-8 text-center">
            <DoorOpen aria-hidden className="size-12 text-suave" />
            <p className="text-2xl font-bold">Vago</p>
            <p className="text-suave">
              {anteriores[0]?.encerradoEm
                ? `Vago há ${tempoDecorrido(anteriores[0].encerradoEm)}.`
                : "Nenhum inquilino cadastrado ainda."}
            </p>
            <LinkBotao href={`/unidades/${unidade.id}/alugar`} variante="sucesso">
              <KeyRound aria-hidden className="size-5" />
              Alugar para um inquilino
            </LinkBotao>
          </Cartao>
        )
      )}

      {ativo && pagamentos.length > 0 && (
        <section aria-labelledby="titulo-pagamentos" className="flex flex-col gap-3">
          <h2 id="titulo-pagamentos" className="text-2xl font-bold">Pagamentos</h2>
          <ul className="flex flex-col gap-3">
            {pagamentos.map((p) => (
              <LinhaPagamento key={p.id} dados={{ ...paraLinha(p, configuracao, dataHoje, { mostrarMes: true }),
                titulo: `Aluguel de ${formatarData(p.competencia).slice(3)}` }} />
            ))}
          </ul>
        </section>
      )}

      {anteriores.length > 0 && (
        <Cartao>
          <h2 className="mb-3 text-xl font-bold">Inquilinos anteriores</h2>
          <ul className="flex flex-col divide-y divide-borda">
            {anteriores.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 py-3">
                <Link href={`/inquilinos/${c.inquilino.id}`} className="font-bold text-marca underline">
                  {c.inquilino.nome}
                </Link>
                <span className="text-suave">
                  {formatarData(c.dataInicio)} a {formatarData(c.encerradoEm!)} · {tempoDecorrido(c.dataInicio, c.encerradoEm!)}
                </span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Arquivos</h2>
        <Anexos />
      </Cartao>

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
