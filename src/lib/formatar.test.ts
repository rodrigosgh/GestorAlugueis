import { describe, expect, it } from "vitest";
import {
  formatarCompetencia,
  formatarCpf,
  formatarData,
  formatarMoeda,
  formatarTelefone,
  mascararCpf,
  plural,
} from "./formatar";

describe("formatar", () => {
  it("formata moeda em reais", () => {
    expect(formatarMoeda(1234.5)).toBe("R$ 1.234,50");
    expect(formatarMoeda(0)).toBe("R$ 0,00");
  });

  it("formata datas sem depender do fuso horário", () => {
    expect(formatarData("2026-03-09")).toBe("09/03/2026");
    expect(formatarData("2026-03-09T23:59:00Z")).toBe("09/03/2026");
  });

  it("formata a competência por extenso", () => {
    expect(formatarCompetencia("2026-03-01")).toBe("março de 2026");
  });

  it("formata telefone fixo e celular", () => {
    expect(formatarTelefone("11988887777")).toBe("(11) 98888-7777");
    expect(formatarTelefone("1133334444")).toBe("(11) 3333-4444");
  });

  it("formata e mascara CPF", () => {
    expect(formatarCpf("12345678909")).toBe("123.456.789-09");
    expect(mascararCpf("123.456.789-09")).toBe("***.***.***-09");
  });

  it("usa singular e plural", () => {
    expect(plural(1, "mês", "meses")).toBe("1 mês");
    expect(plural(3, "mês", "meses")).toBe("3 meses");
  });
});

describe("formatarData com horário", () => {
  it("usa o dia de Brasília para registros em UTC", async () => {
    const { formatarData } = await import("./formatar");
    expect(formatarData("2026-12-27T01:30:00+00:00")).toBe("26/12/2026");
    expect(formatarData("2026-12-27")).toBe("27/12/2026");
  });
});
