import Link from "next/link";
import { CalendarClock, MessageCircle, Pencil, Phone, Trash2, TrendingUp, UserRound } from "lucide-react";
import { encerrarContrato, excluirContrato, registrarReajuste } from "@/app/(sistema)/inquilinos/acoes";
import { linkTelefone, linkWhatsapp } from "@/lib/contato";
import type { ContratoResumo, Reajuste } from "@/lib/dados/inquilinos";
import { diasEntre, hoje, mesesCompletos, proximoAniversario, tempoDecorrido } from "@/lib/datas";
import { formatarData, formatarMoeda, formatarTelefone } from "@/lib/formatar";
import { BotaoConfirmar } from "./BotaoConfirmar";
import { Formulario } from "./Formulario";
import { Campo, CampoMoeda, Cartao, juntar } from "./ui";


/** Destaque de tempo: grande, com ícone e texto, fácil de ler. */
function Destaque({ titulo, valor, detalhe, alerta }: { titulo: string; valor: string; detalhe?: string; alerta?: boolean }) {
  return (
    <div className={juntar("rounded-xl border-2 p-4", alerta ? "border-amber-300 bg-amber-50" : "border-borda bg-fundo")}>
      <p className="text-sm font-bold uppercase tracking-wide text-suave">{titulo}</p>
      <p className="text-2xl font-bold">{valor}</p>
      {detalhe && <p className={alerta ? "font-bold text-amber-900" : "text-suave"}>{detalhe}</p>}
    </div>
  );
}

export function CartaoContrato({
  contrato,
  reajustes,
  mesesAvisoReajuste = 12,
}: {
  contrato: ContratoResumo;
  reajustes: Reajuste[];
  mesesAvisoReajuste?: number;
}) {
  const hojeTexto = hoje();
  const baseReajuste = contrato.ultimoReajusteEm ?? contrato.dataInicio;
  const mesesSemReajuste = mesesCompletos(baseReajuste, hojeTexto);
  const aniversario = proximoAniversario(contrato.dataInicio, hojeTexto);
  const diasAniversario = diasEntre(hojeTexto, aniversario.data);
  const diasFim = contrato.dataFim ? diasEntre(hojeTexto, contrato.dataFim) : null;
  const tel = contrato.inquilino.telefone;

  return (
    <Cartao className="flex flex-col gap-5 border-2 border-green-300">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-green-100 text-green-800">
            <UserRound aria-hidden className="size-7" />
          </span>
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-green-800">Inquilino atual</p>
            <Link href={`/inquilinos/${contrato.inquilino.id}`} className="text-2xl font-bold underline-offset-4 hover:underline">
              {contrato.inquilino.nome}
            </Link>
          </div>
        </div>
        {tel && (
          <div className="flex flex-wrap gap-2">
            <a href={linkWhatsapp(tel)} target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-green-700 px-4 font-bold text-white hover:bg-green-800">
              <MessageCircle aria-hidden className="size-5" /> WhatsApp
            </a>
            <a href={linkTelefone(tel)}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-borda px-4 font-bold hover:border-marca">
              <Phone aria-hidden className="size-5" /> {formatarTelefone(tel)}
            </a>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Destaque titulo="Mora aqui há" valor={tempoDecorrido(contrato.dataInicio, hojeTexto)}
          detalhe={`Desde ${formatarData(contrato.dataInicio)}`} />
        <Destaque
          titulo="Sem reajuste há"
          valor={tempoDecorrido(baseReajuste, hojeTexto)}
          detalhe={contrato.ultimoReajusteEm ? `Último em ${formatarData(contrato.ultimoReajusteEm)}` : "Nunca reajustado"}
          alerta={mesesSemReajuste >= mesesAvisoReajuste}
        />
        <Destaque
          titulo="Aniversário do contrato"
          valor={diasAniversario === 0 ? "Hoje!" : formatarData(aniversario.data)}
          detalhe={`${aniversario.anos} ${aniversario.anos === 1 ? "ano" : "anos"}${diasAniversario > 0 ? ` · em ${diasAniversario} dias` : ""}`}
          alerta={diasAniversario <= 30}
        />
      </div>

      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <div><dt className="text-suave">Aluguel</dt><dd className="text-xl font-bold">{formatarMoeda(contrato.valorAluguel)}</dd></div>
        <div><dt className="text-suave">Vencimento</dt><dd className="text-xl font-bold">Todo dia {contrato.diaVencimento}</dd></div>
        <div>
          <dt className="text-suave">Fim do contrato</dt>
          <dd className={juntar("font-bold", diasFim != null && diasFim <= 60 && "text-amber-800")}>
            {contrato.dataFim
              ? `${formatarData(contrato.dataFim)}${diasFim != null ? (diasFim < 0 ? " (vencido)" : ` · faltam ${diasFim} dias`) : ""}`
              : "Sem prazo definido"}
          </dd>
        </div>
        {contrato.caucao != null && (
          <div><dt className="text-suave">Caução</dt><dd className="font-bold">{formatarMoeda(contrato.caucao)}</dd></div>
        )}
        <div><dt className="text-suave">Pagamentos controlados desde</dt><dd className="font-bold">{formatarData(contrato.controleDesde)}</dd></div>
      </dl>
      {contrato.observacoes && <p className="whitespace-pre-line text-suave">{contrato.observacoes}</p>}

      <div className="flex flex-col gap-3">
        <details className="rounded-xl border-2 border-borda p-4">
          <summary className="flex cursor-pointer items-center gap-2 text-lg font-bold text-marca">
            <TrendingUp aria-hidden className="size-5" /> Registrar reajuste
          </summary>
          <div className="mt-4">
            <Formulario acao={registrarReajuste.bind(null, contrato.id)} textoBotao="Registrar reajuste" limparAoSalvar>
              <div className="grid gap-4 sm:grid-cols-2">
                <CampoMoeda rotulo="Novo valor do aluguel" name="valor_novo" required />
                <Campo rotulo="A partir de" name="data" type="date" required defaultValue={hojeTexto} />
              </div>
              <Campo rotulo="Observação" name="observacao" maxLength={500} placeholder="Ex.: reajuste anual combinado" />
            </Formulario>
            {reajustes.length > 0 && (
              <ul className="mt-4 flex flex-col gap-1 text-suave">
                {reajustes.map((r) => (
                  <li key={r.id}>
                    {formatarData(r.data)}: {formatarMoeda(r.valorAnterior)} → <strong>{formatarMoeda(r.valorNovo)}</strong>
                    {r.observacao && ` · ${r.observacao}`}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>

        <details className="rounded-xl border-2 border-borda p-4">
          <summary className="flex cursor-pointer items-center gap-2 text-lg font-bold text-marca">
            <CalendarClock aria-hidden className="size-5" /> Encerrar contrato (inquilino saiu)
          </summary>
          <div className="mt-4">
            <Formulario acao={encerrarContrato.bind(null, contrato.id)} textoBotao="Encerrar contrato" variante="perigo">
              <Campo rotulo="Data de saída" name="encerrado_em" type="date" required defaultValue={hojeTexto}
                dica="Cobranças que vencem depois dessa data deixam de ser cobradas." />
            </Formulario>
          </div>
        </details>

        <div className="flex flex-wrap gap-3">
          <Link href={`/contratos/${contrato.id}/editar`}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl px-4 font-bold text-marca hover:bg-marca-clara">
            <Pencil aria-hidden className="size-5" /> Corrigir dados do contrato
          </Link>
          <BotaoConfirmar acao={excluirContrato.bind(null, contrato.id)} variante="discreto" textoConfirmar="Sim, excluir"
            pergunta="Excluir este contrato? Use só se foi cadastrado por engano (não pode ter pagamentos registrados).">
            <Trash2 aria-hidden className="size-5" /> Excluir contrato
          </BotaoConfirmar>
        </div>
      </div>
    </Cartao>
  );
}
