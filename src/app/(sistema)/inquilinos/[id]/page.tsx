import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive, ArchiveRestore, Home, Mail, MessageCircle, Pencil, Phone, Siren, Trash2 } from "lucide-react";
import { Anexos } from "@/components/Anexos";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { Alerta, CabecalhoPagina, Cartao, LinkBotao, juntar } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { linkTelefone, linkWhatsapp } from "@/lib/contato";
import { obterInquilino } from "@/lib/dados/inquilinos";
import { tempoDecorrido } from "@/lib/datas";
import { formatarCpf, formatarData, formatarMoeda, formatarTelefone } from "@/lib/formatar";
import { arquivarInquilino, excluirInquilino } from "../acoes";

export const metadata: Metadata = { title: "Inquilino" };

export default async function PaginaInquilino({ params }: PageProps<"/inquilinos/[id]">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const inquilino = await obterInquilino(usuario.id, id).catch(() => null);
  if (!inquilino) notFound();

  const ativos = inquilino.contratos.filter((c) => !c.encerradoEm);

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo={inquilino.nome}
        descricao={ativos.length ? ativos.map((c) => `${c.imovel.nome} - ${c.unidade.identificacao}`).join(" · ") : "Sem contrato ativo"}
        voltar={{ href: "/inquilinos", texto: "Inquilinos" }}
        acao={
          <LinkBotao href={`/inquilinos/${id}/editar`} variante="secundario">
            <Pencil aria-hidden className="size-5" /> Editar
          </LinkBotao>
        }
      />
      {inquilino.arquivado && <Alerta tipo="atencao" titulo="Inquilino arquivado" />}

      <Cartao className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Contato</h2>
        <div className="flex flex-wrap gap-2">
          {inquilino.telefone && (
            <>
              <a href={linkWhatsapp(inquilino.telefone)} target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-green-700 px-4 font-bold text-white hover:bg-green-800">
                <MessageCircle aria-hidden className="size-5" /> WhatsApp
              </a>
              <a href={linkTelefone(inquilino.telefone)}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-borda px-4 font-bold hover:border-marca">
                <Phone aria-hidden className="size-5" /> {formatarTelefone(inquilino.telefone)}
              </a>
            </>
          )}
          {inquilino.email && (
            <a href={`mailto:${inquilino.email}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-borda px-4 font-bold hover:border-marca">
              <Mail aria-hidden className="size-5" /> {inquilino.email}
            </a>
          )}
          {!inquilino.telefone && !inquilino.email && <p className="text-suave">Nenhum contato cadastrado.</p>}
        </div>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          <div><dt className="text-suave">CPF</dt><dd className="font-bold">{inquilino.cpf ? formatarCpf(inquilino.cpf) : "Não informado"}</dd></div>
          <div><dt className="text-suave">RG</dt><dd className="font-bold">{inquilino.rg ?? "Não informado"}</dd></div>
        </dl>
        {(inquilino.contatoEmergenciaNome || inquilino.contatoEmergenciaTelefone) && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-red-950">
            <Siren aria-hidden className="size-5" />
            <span className="font-bold">Emergência:</span>
            {inquilino.contatoEmergenciaNome}
            {inquilino.contatoEmergenciaTelefone && (
              <a href={linkTelefone(inquilino.contatoEmergenciaTelefone)} className="font-bold underline">
                {formatarTelefone(inquilino.contatoEmergenciaTelefone)}
              </a>
            )}
          </div>
        )}
        {inquilino.observacoes && <p className="whitespace-pre-line text-suave">{inquilino.observacoes}</p>}
      </Cartao>

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Contratos</h2>
        {inquilino.contratos.length === 0 ? (
          <p className="text-suave">Nenhum contrato. Para alugar, abra um apartamento vago e toque em “Alugar”.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {inquilino.contratos.map((c) => (
              <li key={c.id}>
                <Link href={`/unidades/${c.unidade.id}`}
                  className={juntar("flex flex-col gap-1 rounded-xl border-2 p-4 hover:border-marca",
                    c.encerradoEm ? "border-borda" : "border-green-300")}>
                  <span className="flex items-center gap-2 text-lg font-bold">
                    <Home aria-hidden className="size-5" /> {c.imovel.nome} - {c.unidade.identificacao}
                    <span className={juntar("ml-auto rounded-full px-3 py-0.5 text-sm",
                      c.encerradoEm ? "bg-gray-100 text-gray-700" : "bg-green-100 text-green-900")}>
                      {c.encerradoEm ? "Encerrado" : "Ativo"}
                    </span>
                  </span>
                  <span className="text-suave">
                    {formatarData(c.dataInicio)} {c.encerradoEm ? `a ${formatarData(c.encerradoEm)}` : "até hoje"} ·{" "}
                    {tempoDecorrido(c.dataInicio, c.encerradoEm ?? undefined)} · {formatarMoeda(c.valorAluguel)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Documentos</h2>
        <Anexos />
      </Cartao>

      <Cartao className="flex flex-wrap gap-3">
        <BotaoConfirmar
          acao={arquivarInquilino.bind(null, id, !inquilino.arquivado)}
          pergunta={inquilino.arquivado ? "Reativar este inquilino?" : "Arquivar este inquilino? O histórico continua guardado."}
          textoConfirmar={inquilino.arquivado ? "Sim, reativar" : "Sim, arquivar"}
          varianteConfirmar="primario"
        >
          {inquilino.arquivado ? <ArchiveRestore aria-hidden className="size-5" /> : <Archive aria-hidden className="size-5" />}
          {inquilino.arquivado ? "Reativar" : "Arquivar"}
        </BotaoConfirmar>
        <BotaoConfirmar acao={excluirInquilino.bind(null, id)} variante="discreto" textoConfirmar="Sim, excluir"
          pergunta={`Excluir ${inquilino.nome}? Isso não pode ser desfeito.`}>
          <Trash2 aria-hidden className="size-5" /> Excluir
        </BotaoConfirmar>
      </Cartao>
    </div>
  );
}
