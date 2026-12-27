import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

beforeAll(() => {
  process.env.CHAVE_CRIPTOGRAFIA = randomBytes(32).toString("base64");
});

describe("cripto", async () => {
  const { cifrar, decifrar, decifrarSeguro, indiceCpf } = await import("./cripto");

  it("cifra e decifra", () => {
    const cifrado = cifrar("12345678909");
    expect(cifrado).toMatch(/^v1:/);
    expect(cifrado).not.toContain("12345678909");
    expect(decifrar(cifrado)).toBe("12345678909");
  });

  it("usa IV aleatório: o mesmo texto gera cifras diferentes", () => {
    expect(cifrar("abc")).not.toBe(cifrar("abc"));
  });

  it("detecta adulteração", () => {
    const cifrado = cifrar("12345678909");
    const bytes = Buffer.from(cifrado.slice(3), "base64");
    bytes[bytes.length - 1] ^= 1;
    expect(() => decifrar(`v1:${bytes.toString("base64")}`)).toThrow();
    expect(decifrarSeguro(`v1:${bytes.toString("base64")}`)).toBeNull();
  });

  it("gera índice estável de 64 caracteres hexadecimais", () => {
    expect(indiceCpf("12345678909")).toBe(indiceCpf("12345678909"));
    expect(indiceCpf("12345678909")).toMatch(/^[0-9a-f]{64}$/);
    expect(indiceCpf("12345678909")).not.toBe(indiceCpf("12345678900"));
  });

  it("recusa chave ausente", () => {
    const chave = process.env.CHAVE_CRIPTOGRAFIA;
    delete process.env.CHAVE_CRIPTOGRAFIA;
    expect(() => cifrar("x")).toThrow(/CHAVE_CRIPTOGRAFIA/);
    process.env.CHAVE_CRIPTOGRAFIA = chave;
  });
});
