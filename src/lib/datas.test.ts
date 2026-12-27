import { describe, expect, it } from "vitest";
import {
  diasEntre,
  hoje,
  inicioDoMes,
  mesesCompletos,
  proximoAniversario,
  somarMeses,
  tempoDecorrido,
} from "./datas";

describe("datas", () => {
  it("usa o horário de Brasília", () => {
    // 02:00 UTC do dia 1º ainda é dia 31 em Brasília (UTC-3)
    expect(hoje(new Date("2027-01-01T02:00:00Z"))).toBe("2026-12-31");
    expect(hoje(new Date("2027-01-01T04:00:00Z"))).toBe("2027-01-01");
  });

  it("calcula início do mês e diferença em dias", () => {
    expect(inicioDoMes("2026-12-27")).toBe("2026-12-01");
    expect(diasEntre("2026-12-25", "2027-01-05")).toBe(11);
  });

  it("soma meses respeitando o fim do mês", () => {
    expect(somarMeses("2026-01-31", 1)).toBe("2026-02-28");
    expect(somarMeses("2028-01-31", 1)).toBe("2028-02-29");
    expect(somarMeses("2026-11-15", 3)).toBe("2027-02-15");
  });

  it("conta meses completos", () => {
    expect(mesesCompletos("2025-03-10", "2026-03-09")).toBe(11);
    expect(mesesCompletos("2025-03-10", "2026-03-10")).toBe(12);
  });

  it("escreve o tempo por extenso", () => {
    expect(tempoDecorrido("2024-09-10", "2026-12-27")).toBe("2 anos e 3 meses");
    expect(tempoDecorrido("2026-07-01", "2026-12-27")).toBe("5 meses");
    expect(tempoDecorrido("2025-12-27", "2026-12-27")).toBe("1 ano");
    expect(tempoDecorrido("2026-12-15", "2026-12-27")).toBe("12 dias");
    expect(tempoDecorrido("2026-12-27", "2026-12-27")).toBe("hoje");
  });

  it("encontra o próximo aniversário", () => {
    expect(proximoAniversario("2024-01-10", "2026-12-27")).toEqual({ data: "2027-01-10", anos: 3 });
    expect(proximoAniversario("2024-12-27", "2026-12-27")).toEqual({ data: "2026-12-27", anos: 2 });
    expect(proximoAniversario("2026-06-01", "2026-12-27")).toEqual({ data: "2027-06-01", anos: 1 });
  });
});
