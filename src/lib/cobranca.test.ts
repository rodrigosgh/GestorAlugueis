import { describe, expect, it } from "vitest";
import { calcularEncargos, montarMensagem, situacaoDaCobranca, valorEmAberto, type RegrasAtraso } from "./cobranca";

const semEncargos: RegrasAtraso = {
  cobrar_multa: false, multa_percentual: 10, cobrar_juros: false, juros_mensal_percentual: 1, dias_carencia: 0,
};
const comEncargos: RegrasAtraso = { ...semEncargos, cobrar_multa: true, cobrar_juros: true };

const base = { vencimento: "2026-12-10", valorTotal: 1500, encargos: 0, valorPago: null, pagoEm: null, dispensado: false };

describe("calcularEncargos", () => {
  it("não cobra nada sem atraso", () => {
    expect(calcularEncargos("2026-12-10", 1500, comEncargos, "2026-12-10").total).toBe(0);
    expect(calcularEncargos("2026-12-10", 1500, comEncargos, "2026-12-05").total).toBe(0);
  });

  it("não cobra nada quando o dono desativou multa e juros", () => {
    expect(calcularEncargos("2026-12-10", 1500, semEncargos, "2027-01-10").total).toBe(0);
  });

  it("cobra multa única e juros proporcionais aos dias", () => {
    const e = calcularEncargos("2026-12-10", 1500, comEncargos, "2026-12-25");
    expect(e.diasAtraso).toBe(15);
    expect(e.multa).toBe(150); // 10%
    expect(e.juros).toBe(7.5); // 1% ao mês * 15/30
    expect(e.total).toBe(157.5);
  });

  it("respeita a carência", () => {
    const regras = { ...comEncargos, dias_carencia: 5 };
    expect(calcularEncargos("2026-12-10", 1500, regras, "2026-12-15").total).toBe(0);
    expect(calcularEncargos("2026-12-10", 1500, regras, "2026-12-16").diasAtraso).toBe(6);
    expect(calcularEncargos("2026-12-10", 1500, regras, "2026-12-16").total).toBeGreaterThan(0);
  });
});

describe("situacaoDaCobranca", () => {
  it("identifica cada situação", () => {
    expect(situacaoDaCobranca(base, "2026-12-01")).toBe("a_vencer");
    expect(situacaoDaCobranca(base, "2026-12-10")).toBe("vence_hoje");
    expect(situacaoDaCobranca(base, "2026-12-11")).toBe("atrasado");
    expect(situacaoDaCobranca({ ...base, valorPago: 1500, pagoEm: "2026-12-10" }, "2026-12-20")).toBe("pago");
    expect(situacaoDaCobranca({ ...base, valorPago: 500, pagoEm: "2026-12-10" }, "2026-12-20")).toBe("parcial");
    expect(situacaoDaCobranca({ ...base, dispensado: true }, "2026-12-20")).toBe("dispensado");
  });

  it("considera os encargos cobrados para dizer se está quitado", () => {
    const c = { ...base, encargos: 157.5, valorPago: 1500, pagoEm: "2026-12-25" };
    expect(situacaoDaCobranca(c, "2026-12-25")).toBe("parcial");
    expect(situacaoDaCobranca({ ...c, valorPago: 1657.5 }, "2026-12-25")).toBe("pago");
  });
});

describe("valorEmAberto", () => {
  it("soma encargos quando atrasado e desconta pagamentos parciais", () => {
    expect(valorEmAberto(base, comEncargos, "2026-12-25")).toBe(1657.5);
    expect(valorEmAberto(base, semEncargos, "2026-12-25")).toBe(1500);
    expect(valorEmAberto({ ...base, valorPago: 1000, pagoEm: "2026-12-10" }, comEncargos, "2026-12-25")).toBe(500);
    expect(valorEmAberto({ ...base, valorPago: 1500, pagoEm: "2026-12-10" }, comEncargos, "2026-12-25")).toBe(0);
  });
});

describe("montarMensagem", () => {
  it("preenche as variáveis e o Pix", () => {
    const texto = montarMensagem("Olá, {nome}! Aluguel de {mes} ({imovel} - {unidade}): {valor}, vence {vencimento}. {pix}Obrigado!", {
      nome: "Maria da Silva", mes: "dezembro", imovel: "Ed. Sol", unidade: "Apto 1", valor: "R$ 1.500,00",
      vencimento: "10/12/2026", pix: "chave@pix.com",
    });
    expect(texto).toBe("Olá, Maria! Aluguel de dezembro (Ed. Sol - Apto 1): R$ 1.500,00, vence 10/12/2026. Chave Pix: chave@pix.com. Obrigado!");
  });

  it("remove o trecho do Pix quando não há chave", () => {
    expect(montarMensagem("Valor {valor}. {pix}Obrigado!", {
      nome: "A", mes: "", imovel: "", unidade: "", valor: "R$ 1,00", vencimento: "", pix: null,
    })).toBe("Valor R$ 1,00. Obrigado!");
  });
});
