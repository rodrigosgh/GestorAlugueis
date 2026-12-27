import type { TotalMes } from "@/lib/dados/relatorios";
import { formatarMoeda, nomeDoMes } from "@/lib/formatar";

/**
 * Barras do valor recebido em cada mês (uma série, cor da marca).
 * Dica ao passar o mouse ou focar com o teclado; a tabela abaixo do
 * gráfico traz todos os números (acessibilidade).
 */
export function GraficoMensal({ meses }: { meses: TotalMes[] }) {
  const maximo = Math.max(...meses.map((m) => Math.max(m.recebido, m.previsto)), 1);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-suave">Valor recebido em cada mês</figcaption>
      <div className="relative flex h-56 items-end gap-1 border-b-2 border-gray-300 pt-8 sm:gap-2" role="img"
        aria-label="Gráfico de barras do valor recebido por mês. Os valores estão na tabela abaixo.">
        {meses.map((m) => {
          const altura = (m.recebido / maximo) * 100;
          return (
            <div key={m.competencia} tabIndex={0}
              className="group relative flex h-full flex-1 flex-col justify-end rounded-t outline-none focus-visible:ring-2 focus-visible:ring-marca">
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max -translate-x-1/2 rounded-lg bg-texto px-3 py-2 text-sm text-white shadow-lg group-hover:block group-focus:block">
                <strong>{nomeDoMes(m.competencia)}</strong><br />
                Recebido: {formatarMoeda(m.recebido)}<br />
                Previsto: {formatarMoeda(m.previsto)}
              </div>
              <div className="w-full rounded-t-[4px] bg-marca transition-opacity group-hover:opacity-80"
                style={{ height: `${altura}%`, minHeight: m.recebido > 0 ? 2 : 0 }} />
            </div>
          );
        })}
      </div>
      <div className="flex gap-1 sm:gap-2" aria-hidden>
        {meses.map((m) => (
          <span key={m.competencia} className="flex-1 text-center text-sm text-suave">
            {nomeDoMes(m.competencia).slice(0, 3)}
          </span>
        ))}
      </div>
    </figure>
  );
}
