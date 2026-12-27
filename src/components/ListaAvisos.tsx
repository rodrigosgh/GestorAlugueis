import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  CalendarHeart,
  ChevronRight,
  Clock,
  DoorOpen,
  FileWarning,
  PartyPopper,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { Aviso, TipoAviso } from "@/lib/avisos";
import { juntar } from "./ui";

const ICONE: Record<TipoAviso, LucideIcon> = {
  atraso: AlertCircle,
  vencimento: Clock,
  fim_contrato: CalendarClock,
  aniversario: CalendarHeart,
  reajuste: TrendingUp,
  vago: DoorOpen,
  cadastro_incompleto: FileWarning,
};

const ESTILO = {
  1: "border-red-300 bg-red-50 [&_.icone]:bg-red-600 [&_.icone]:text-white",
  2: "border-amber-300 bg-amber-50 [&_.icone]:bg-amber-500 [&_.icone]:text-white",
  3: "border-borda bg-cartao [&_.icone]:bg-marca-clara [&_.icone]:text-marca",
} as const;

const ROTULO = { 1: "Urgente", 2: "Atenção", 3: "Para saber" } as const;

function CartaoAviso({ aviso }: { aviso: Aviso }) {
  const Icone = ICONE[aviso.tipo];
  return (
    <li>
      <Link href={aviso.link}
        className={juntar("flex items-center gap-4 rounded-2xl border-2 p-4 transition-shadow hover:shadow-md", ESTILO[aviso.prioridade])}>
        <span className="icone flex size-12 shrink-0 items-center justify-center rounded-full">
          <Icone aria-hidden className="size-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="sr-only">{ROTULO[aviso.prioridade]}: </span>
          <span className="block text-lg font-bold leading-snug">{aviso.titulo}</span>
          <span className="block text-suave">{aviso.texto}</span>
          <span className="mt-1 inline-block font-bold text-marca sm:hidden">{aviso.textoLink} →</span>
        </span>
        <span className="hidden items-center gap-1 font-bold text-marca sm:flex">
          {aviso.textoLink} <ChevronRight aria-hidden className="size-5" />
        </span>
      </Link>
    </li>
  );
}

/** Lista de avisos: os importantes primeiro; os demais ficam recolhidos. */
export function ListaAvisos({ avisos, limite = 6 }: { avisos: Aviso[]; limite?: number }) {
  if (avisos.length === 0) {
    return (
      <div className="flex items-center gap-4 rounded-2xl border-2 border-green-300 bg-green-50 p-5 text-green-950">
        <PartyPopper aria-hidden className="size-10 shrink-0" />
        <div>
          <p className="text-xl font-bold">Tudo em dia!</p>
          <p>Nenhum aviso no momento.</p>
        </div>
      </div>
    );
  }
  const principais = avisos.slice(0, limite);
  const resto = avisos.slice(limite);
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {principais.map((a) => <CartaoAviso key={a.id} aviso={a} />)}
      </ul>
      {resto.length > 0 && (
        <details>
          <summary className="cursor-pointer rounded-xl py-2 text-lg font-bold text-marca">
            Ver mais {resto.length} aviso{resto.length > 1 && "s"}
          </summary>
          <ul className="mt-3 flex flex-col gap-3">
            {resto.map((a) => <CartaoAviso key={a.id} aviso={a} />)}
          </ul>
        </details>
      )}
    </div>
  );
}
