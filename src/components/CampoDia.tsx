import { CampoSelecao } from "./ui";

/** Seleção do dia de vencimento (1 a 31). */
export function CampoDia({ defaultValue = 10, name = "dia_vencimento" }: { defaultValue?: number; name?: string }) {
  return (
    <CampoSelecao
      rotulo="Dia do vencimento"
      name={name}
      defaultValue={String(defaultValue)}
      required
      dica="Em meses mais curtos, os dias 29, 30 e 31 viram o último dia do mês."
    >
      {Array.from({ length: 31 }, (_, i) => i + 1).map((dia) => (
        <option key={dia} value={dia}>
          Dia {dia}
        </option>
      ))}
    </CampoSelecao>
  );
}
