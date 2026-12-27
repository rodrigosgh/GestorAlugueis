import { Building2 } from "lucide-react";
import type { ReactNode } from "react";

/** Moldura das telas de login, cadastro e aguardando aprovação. */
export function TelaEntrada({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-marca text-white">
            <Building2 aria-hidden className="size-9" />
          </span>
          <p className="text-lg font-bold text-marca">Gestor de Aluguéis</p>
          <h1 className="text-2xl font-bold">{titulo}</h1>
        </div>
        <div className="rounded-2xl border border-borda bg-cartao p-6 shadow-sm">{children}</div>
      </div>
    </main>
  );
}
