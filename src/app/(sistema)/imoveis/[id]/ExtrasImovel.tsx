import { Trash2 } from "lucide-react";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { Formulario } from "@/components/Formulario";
import { Campo, CampoMoeda } from "@/components/ui";
import type { ExtraImovel } from "@/lib/dados/imoveis";
import { formatarMoeda } from "@/lib/formatar";
import { adicionarExtra, editarExtra, excluirExtra } from "../acoes";

/** Cobranças extras do imóvel: condomínio, água, IPTU... */
export function ExtrasImovel({ imovelId, extras }: { imovelId: string; extras: ExtraImovel[] }) {
  const totalAtivo = extras.filter((e) => e.ativo).reduce((s, e) => s + e.valor, 0);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-suave">
        Valores somados ao aluguel de <strong>todas</strong> as unidades deste imóvel, todo mês. O valor de
        um mês específico (ex.: conta de água) pode ser ajustado na tela de pagamentos.
      </p>

      {extras.length > 0 && (
        <ul className="flex flex-col gap-3">
          {extras.map((extra) => (
            <li key={extra.id} className="rounded-xl border border-borda bg-fundo p-4">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-bold">
                    {extra.descricao}
                    {!extra.ativo && <span className="ml-2 text-base font-normal text-suave">(pausada)</span>}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="text-lg font-bold">{formatarMoeda(extra.valor)}</span>
                    <span className="rounded-lg px-2 py-1 font-bold text-marca underline">Alterar</span>
                  </span>
                </summary>
                <div className="mt-4 flex flex-col gap-4">
                  <Formulario acao={editarExtra.bind(null, extra.id)}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Campo rotulo="Descrição" name="descricao" defaultValue={extra.descricao} required maxLength={60} />
                      <CampoMoeda rotulo="Valor mensal" name="valor" defaultValue={extra.valor} required />
                    </div>
                    <label className="flex items-center gap-3 font-bold">
                      <input type="checkbox" name="ativo" defaultChecked={extra.ativo} className="size-6 accent-[var(--marca)]" />
                      Cobrar todo mês (desmarque para pausar)
                    </label>
                  </Formulario>
                  <BotaoConfirmar
                    acao={excluirExtra.bind(null, extra.id)}
                    pergunta={`Remover “${extra.descricao}”? As cobranças já geradas não mudam.`}
                    textoConfirmar="Sim, remover"
                    variante="discreto"
                  >
                    <Trash2 aria-hidden className="size-5" />
                    Remover cobrança
                  </BotaoConfirmar>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      {extras.length > 0 && (
        <p className="text-right text-lg">
          Total por unidade: <strong>{formatarMoeda(totalAtivo)}</strong>
        </p>
      )}

      <details className="rounded-xl border-2 border-dashed border-borda p-4">
        <summary className="cursor-pointer text-lg font-bold text-marca">+ Adicionar cobrança extra</summary>
        <div className="mt-4">
          <Formulario acao={adicionarExtra.bind(null, imovelId)} textoBotao="Adicionar" limparAoSalvar>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Descrição" name="descricao" required maxLength={60} placeholder="Ex.: Condomínio" />
              <CampoMoeda rotulo="Valor mensal" name="valor" required />
            </div>
          </Formulario>
        </div>
      </details>
    </div>
  );
}
