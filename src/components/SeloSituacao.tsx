import { AlertCircle, Ban, CheckCircle2, CircleDashed, Clock, PieChart } from "lucide-react";
import { ROTULO_SITUACAO, type Situacao } from "@/lib/cobranca";
import { juntar } from "./ui";

const ESTILO: Record<Situacao, { classe: string; icone: typeof Clock }> = {
  pago: { classe: "bg-green-100 text-green-900 border-green-300", icone: CheckCircle2 },
  parcial: { classe: "bg-orange-100 text-orange-900 border-orange-300", icone: PieChart },
  atrasado: { classe: "bg-red-100 text-red-900 border-red-300", icone: AlertCircle },
  vence_hoje: { classe: "bg-amber-100 text-amber-900 border-amber-300", icone: Clock },
  a_vencer: { classe: "bg-blue-50 text-blue-900 border-blue-200", icone: CircleDashed },
  dispensado: { classe: "bg-gray-100 text-gray-700 border-gray-300", icone: Ban },
};

/** Situação do pagamento: sempre cor + ícone + texto (nunca só a cor). */
export function SeloSituacao({ situacao, detalhe, className }: { situacao: Situacao; detalhe?: string; className?: string }) {
  const { classe, icone: Icone } = ESTILO[situacao];
  return (
    <span className={juntar("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold", classe, className)}>
      <Icone aria-hidden className="size-4" />
      {ROTULO_SITUACAO[situacao]}
      {detalhe && <span className="font-normal">· {detalhe}</span>}
    </span>
  );
}
