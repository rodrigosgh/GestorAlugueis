import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive, ArchiveRestore, DoorOpen, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { Alerta, CabecalhoPagina, Cartao, EstadoVazio, LinkBotao, juntar } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterImovel } from "@/lib/dados/imoveis";
import { formatarMoeda } from "@/lib/formatar";
import { TIPOS_IMOVEL, termoUnidade } from "@/lib/tipos";
import { arquivarImovel, excluirImovel } from "../acoes";
import { ExtrasImovel } from "./ExtrasImovel";

export const metadata: Metadata = { title: "Imóvel" };

export default async function PaginaImovel({ params, searchParams }: PageProps<"/imoveis/[id]">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const { novo } = await searchParams;
  const imovel = await obterImovel(usuario.id, id).catch(() => null);
  if (!imovel) notFound();

  const termo = termoUnidade(imovel.tipo);
  const termoPlural = termoUnidade(imovel.tipo, true);
  const ativas = imovel.unidades.filter((u) => !u.arquivada);
  const arquivadas = imovel.unidades.filter((u) => u.arquivada);

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo={imovel.nome}
        descricao={[TIPOS_IMOVEL[imovel.tipo], imovel.endereco, imovel.cidade].filter(Boolean).join(" · ")}
        voltar={{ href: "/imoveis", texto: "Imóveis" }}
        acao={
          <LinkBotao href={`/imoveis/${imovel.id}/editar`} variante="secundario">
            <Pencil aria-hidden className="size-5" />
            Editar
          </LinkBotao>
        }
      />

      {novo === "1" && (
        <Alerta tipo="sucesso" titulo="Imóvel cadastrado!">
          Agora adicione os {termoPlural} deste imóvel.
        </Alerta>
      )}
      {imovel.arquivado && (
        <Alerta tipo="atencao" titulo="Imóvel arquivado">
          Ele não aparece na lista principal nem nos relatórios do mês.
        </Alerta>
      )}
      {imovel.observacoes && <Cartao className="whitespace-pre-line text-suave">{imovel.observacoes}</Cartao>}

      <section aria-labelledby="titulo-unidades" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="titulo-unidades" className="text-2xl font-bold capitalize">
            {termoPlural} ({ativas.length})
          </h2>
          {!imovel.arquivado && (
            <LinkBotao href={`/imoveis/${imovel.id}/unidades/nova`}>
              <Plus aria-hidden className="size-5" />
              Adicionar {termo}
            </LinkBotao>
          )}
        </div>

        {ativas.length === 0 ? (
          <EstadoVazio
            icone={DoorOpen}
            titulo={`Nenhum ${termo} cadastrado`}
            texto={`Cadastre os ${termoPlural} para depois registrar os inquilinos. Dá para cadastrar vários de uma vez.`}
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ativas.map((u) => (
              <li key={u.id}>
                <Link
                  href={`/unidades/${u.id}`}
                  className={juntar(
                    "flex h-full flex-col gap-2 rounded-2xl border-2 bg-cartao p-4 shadow-sm transition-colors hover:border-marca",
                    u.contrato ? "border-green-300" : "border-borda",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xl font-bold">{u.identificacao}</p>
                    <span
                      className={juntar(
                        "rounded-full px-3 py-1 text-sm font-bold",
                        u.contrato ? "bg-green-100 text-green-900" : "bg-gray-100 text-gray-700",
                      )}
                    >
                      {u.contrato ? "Alugado" : "Vago"}
                    </span>
                  </div>
                  {u.contrato ? (
                    <p className="flex items-center gap-2">
                      <UserRound aria-hidden className="size-5 text-suave" />
                      <span className="truncate font-bold">{u.contrato.inquilinoNome}</span>
                    </p>
                  ) : (
                    <p className="text-suave">Sem inquilino</p>
                  )}
                  <p className="text-suave">
                    {formatarMoeda(u.contrato?.valorAluguel ?? u.valorAluguel)} · vence dia {u.diaVencimento}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {arquivadas.length > 0 && (
          <details className="text-suave">
            <summary className="cursor-pointer font-bold">
              {arquivadas.length} arquivado(s)
            </summary>
            <ul className="mt-2 flex flex-wrap gap-2">
              {arquivadas.map((u) => (
                <li key={u.id}>
                  <Link href={`/unidades/${u.id}`} className="rounded-lg border border-borda px-3 py-1 underline">
                    {u.identificacao}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <Cartao>
        <h2 className="mb-3 text-2xl font-bold">Cobranças extras</h2>
        <ExtrasImovel imovelId={imovel.id} extras={imovel.extras} />
      </Cartao>

      <Cartao className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Outras opções</h2>
        <div className="flex flex-wrap gap-3">
          <BotaoConfirmar
            acao={arquivarImovel.bind(null, imovel.id, !imovel.arquivado)}
            pergunta={
              imovel.arquivado
                ? "Reativar este imóvel?"
                : "Arquivar este imóvel? Ele sai da lista principal, mas o histórico continua guardado."
            }
            textoConfirmar={imovel.arquivado ? "Sim, reativar" : "Sim, arquivar"}
            varianteConfirmar="primario"
          >
            {imovel.arquivado ? <ArchiveRestore aria-hidden className="size-5" /> : <Archive aria-hidden className="size-5" />}
            {imovel.arquivado ? "Reativar imóvel" : "Arquivar imóvel"}
          </BotaoConfirmar>
          <BotaoConfirmar
            acao={excluirImovel.bind(null, imovel.id)}
            pergunta={`Excluir “${imovel.nome}” e todos os ${termoPlural} sem contrato? Isso não pode ser desfeito.`}
            textoConfirmar="Sim, excluir"
            variante="discreto"
          >
            <Trash2 aria-hidden className="size-5" />
            Excluir imóvel
          </BotaoConfirmar>
        </div>
      </Cartao>
    </div>
  );
}
