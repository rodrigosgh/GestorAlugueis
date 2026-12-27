import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Ban, RotateCcw } from "lucide-react";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { Formulario } from "@/components/Formulario";
import { LinhaPagamento } from "@/components/LinhaPagamento";
import { CabecalhoPagina, Campo, CampoMoeda, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { calcularEncargos } from "@/lib/cobranca";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { obterPagamento } from "@/lib/dados/pagamentos";
import { hoje } from "@/lib/datas";
import { formatarCompetencia, formatarMoeda } from "@/lib/formatar";
import { paraLinha } from "@/lib/linhas";
import { dispensarCobranca, editarCobranca } from "../acoes";

export const metadata: Metadata = { title: "Cobrança" };

export default async function PaginaPagamento({ params }: PageProps<"/pagamentos/[id]">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const config = await obterConfiguracao(usuario.id);
  const p = await obterPagamento(usuario.id, id, config).catch(() => null);
  if (!p) notFound();

  const dataHoje = hoje();
  const encargos = p.situacao === "atrasado" ? calcularEncargos(p.vencimento, p.valorTotal, config, dataHoje) : null;
  const linhasExtras = [...p.extras, { descricao: "", valor: 0 }, { descricao: "", valor: 0 }];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <CabecalhoPagina
        titulo={`Aluguel de ${formatarCompetencia(p.competencia)}`}
        descricao={`${p.imovel.nome} - ${p.unidade.identificacao} · ${p.inquilino.nome}`}
        voltar={{ href: `/pagamentos?mes=${p.competencia.slice(0, 7)}`, texto: "Pagamentos" }}
      />

      <ul><LinhaPagamento dados={paraLinha(p, config, dataHoje)} /></ul>

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Composição do valor</h2>
        <dl className="flex flex-col divide-y divide-borda text-lg">
          <div className="flex justify-between py-2"><dt>Aluguel</dt><dd>{formatarMoeda(p.valorAluguel)}</dd></div>
          {p.extras.map((e, i) => (
            <div key={i} className="flex justify-between py-2"><dt>{e.descricao}</dt><dd>{formatarMoeda(e.valor)}</dd></div>
          ))}
          <div className="flex justify-between py-2 font-bold"><dt>Total do mês</dt><dd>{formatarMoeda(p.valorTotal)}</dd></div>
          {p.encargos > 0 && (
            <div className="flex justify-between py-2"><dt>Multa e juros cobrados</dt><dd>{formatarMoeda(p.encargos)}</dd></div>
          )}
          {encargos && encargos.total > 0 && (
            <>
              <div className="flex justify-between py-2 text-red-800">
                <dt>Multa ({config.multa_percentual}%)</dt><dd>{formatarMoeda(encargos.multa)}</dd>
              </div>
              <div className="flex justify-between py-2 text-red-800">
                <dt>Juros ({encargos.diasAtraso} dias)</dt><dd>{formatarMoeda(encargos.juros)}</dd>
              </div>
            </>
          )}
          {p.valorPago != null && (
            <div className="flex justify-between py-2 text-green-800"><dt>Recebido</dt><dd>{formatarMoeda(p.valorPago)}</dd></div>
          )}
          <div className="flex justify-between py-2 text-xl font-bold"><dt>Em aberto hoje</dt><dd>{formatarMoeda(p.emAberto)}</dd></div>
        </dl>
        {p.observacao && <p className="mt-3 text-suave">Observação: {p.observacao}</p>}
      </Cartao>

      <Cartao>
        <details>
          <summary className="cursor-pointer text-xl font-bold text-marca">Ajustar a cobrança deste mês</summary>
          <p className="mt-2 text-suave">
            Use para corrigir um valor só deste mês (ex.: conta de água diferente). Os próximos meses não mudam.
          </p>
          <div className="mt-4">
            <Formulario acao={editarCobranca.bind(null, p.id)} textoBotao="Salvar ajustes">
              <div className="grid gap-4 sm:grid-cols-2">
                <CampoMoeda rotulo="Aluguel" name="valor_aluguel" required defaultValue={p.valorAluguel} />
                <Campo rotulo="Vencimento" name="vencimento" type="date" required defaultValue={p.vencimento} />
              </div>
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-2 font-bold">Cobranças extras deste mês</legend>
                {linhasExtras.map((e, i) => (
                  <div key={i} className="grid grid-cols-[1fr_10rem] gap-3">
                    <input name="extra_descricao" defaultValue={e.descricao} placeholder="Descrição (ex.: Água)" maxLength={60}
                      aria-label={`Descrição da cobrança extra ${i + 1}`}
                      className="min-h-12 rounded-xl border-2 border-borda bg-white px-4 focus:border-marca focus:outline-none" />
                    <input name="extra_valor" inputMode="decimal" placeholder="0,00" aria-label={`Valor da cobrança extra ${i + 1}`}
                      defaultValue={e.descricao ? e.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : ""}
                      className="min-h-12 rounded-xl border-2 border-borda bg-white px-4 focus:border-marca focus:outline-none" />
                  </div>
                ))}
                <p className="text-sm text-suave">Para remover uma cobrança extra, apague a descrição e o valor.</p>
              </fieldset>
              <Campo rotulo="Observação" name="observacao" maxLength={500} defaultValue={p.observacao ?? ""} />
            </Formulario>
          </div>
        </details>
      </Cartao>

      {(p.valorPago == null || p.dispensado) && (
        <Cartao>
          <BotaoConfirmar
            acao={dispensarCobranca.bind(null, p.id, !p.dispensado)}
            pergunta={p.dispensado ? "Voltar a cobrar este mês?" : "Dispensar esta cobrança? Ela não será cobrada nem contada como atraso."}
            textoConfirmar={p.dispensado ? "Sim, voltar a cobrar" : "Sim, dispensar"}
            varianteConfirmar="primario"
          >
            {p.dispensado ? <RotateCcw aria-hidden className="size-5" /> : <Ban aria-hidden className="size-5" />}
            {p.dispensado ? "Voltar a cobrar" : "Dispensar este mês"}
          </BotaoConfirmar>
        </Cartao>
      )}
    </div>
  );
}
