import { describe, expect, it } from "vitest";
import { cpfValido, lerValor, valorMonetario, valorOpcional } from "./esquemas";

describe("lerValor", () => {
  it("entende os formatos brasileiros e internacionais", () => {
    expect(lerValor("1.500,50")).toBe(1500.5);
    expect(lerValor("1500,5")).toBe(1500.5);
    expect(lerValor("1500.50")).toBe(1500.5);
    expect(lerValor("R$ 1.500")).toBe(1500);
    expect(lerValor("1.234.567")).toBe(1234567);
    expect(lerValor("300")).toBe(300);
  });

  it("recusa textos inválidos", () => {
    expect(lerValor("abc")).toBeNull();
    expect(lerValor("")).toBeNull();
    expect(lerValor("1,2,3")).toBeNull();
    expect(lerValor("-10")).toBeNull();
    expect(lerValor("10,123")).toBeNull();
  });
});

describe("valorMonetario", () => {
  it("valida obrigatório e opcional", () => {
    expect(valorMonetario("O aluguel").safeParse("1.200,00").data).toBe(1200);
    expect(valorMonetario("O aluguel").safeParse("").success).toBe(false);
    expect(valorOpcional("A caução").safeParse("").data).toBeNull();
    expect(valorOpcional("A caução").safeParse("abc").success).toBe(false);
  });
});

describe("cpfValido", () => {
  it("aceita CPF válido e recusa inválido", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
    expect(cpfValido("529.982.247-26")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("123")).toBe(false);
  });
});
