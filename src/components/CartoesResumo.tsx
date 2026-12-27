import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { Resumo } from "@/lib/linhas";
import { formatarMoeda } from "@/lib/formatar";
import { juntar } from "./ui";

/** Três números grandes: recebido, a receber e atrasado. */
export function CartoesResumo({ resumo }: { resumo: Resumo }) {
  const percentual = resumo.previsto ? Math.min(100, Math.round((resumo.recebido / resumo.previsto) * 100)) : 0;
  const cartoes = [
    { titulo: "Recebido", valor: resumo.recebido, icone: CheckCircle2, classe: "border-green-300 bg-green-50 text-green-950",
      detalhe: `${resumo.quantidadePagos} de ${resumo.total} pagos` },
    { titulo: "A receber", valor: resumo.aReceber, icone: Clock, classe: "border-blue-200 bg-blue-50 text-blue-950",
      detalhe: "Ainda no prazo" },
    { titulo: "Atrasado", valor: resumo.atrasado, icone: AlertCircle,
      classe: resumo.atrasado > 0 ? "border-red-300 bg-red-50 text-red-950" : "border-borda bg-cartao",
      detalhe: resumo.quantidadeAtrasados ? `${resumo.quantidadeAtrasados} cobrança(s)` : "Nenhum atraso" },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {cartoes.map(({ titulo, valor, icone: Icone, classe, detalhe }) => (
          <div key={titulo} className={juntar("rounded-2xl border-2 p-4", classe)}>
            <p className="flex items-center gap-2 font-bold"><Icone aria-hidden className="size-5" /> {titulo}</p>
            <p className="mt-1 text-3xl font-bold">{formatarMoeda(valor)}</p>
            <p className="opacity-80">{detalhe}</p>
          </div>
        ))}
      </div>
      {resumo.previsto > 0 && (
        <div>
          <div className="flex justify-between text-suave">
            <span>{percentual}% recebido</span>
            <span>Previsto: {formatarMoeda(resumo.previsto)}</span>
          </div>
          <div className="mt-1 h-4 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuenow={percentual}
            aria-valuemin={0} aria-valuemax={100} aria-label="Percentual recebido no mês">
            <div className="h-full rounded-full bg-green-600" style={{ width: `${percentual}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
