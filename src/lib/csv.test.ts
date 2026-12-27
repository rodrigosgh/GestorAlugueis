import { describe, expect, it } from "vitest";
import { celula, gerarCsv } from "./csv";

describe("csv", () => {
  it("usa vírgula decimal e escapa separadores", () => {
    expect(celula(1500.5)).toBe("1500,50");
    expect(celula('Ed. "Sol"; bloco A')).toBe('"Ed. ""Sol""; bloco A"');
  });

  it("neutraliza fórmulas (injeção no Excel)", () => {
    expect(celula("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(celula("+5511999")).toBe("'+5511999");
    expect(celula("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("inclui BOM e quebra de linha do Windows", () => {
    const csv = gerarCsv(["A", "B"], [["x", 1]]);
    expect(csv.startsWith("﻿A;B\r\n")).toBe(true);
    expect(csv).toContain("x;1,00");
  });
});
