import { describe, expect, it } from "vitest";
import { gerarAvisos, type EntradaAvisos, type PreferenciasAvisos } from "./avisos";

const prefs: PreferenciasAvisos = {
  aviso_atraso: true, aviso_vencimento: true, aviso_vencimento_dias: 3, aviso_fim_contrato: true,
  aviso_fim_contrato_dias: 60, aviso_aniversario: true, aviso_reajuste: true, aviso_reajuste_meses: 12,
  aviso_vago: true, aviso_vago_dias: 30, aviso_cadastro_incompleto: true,
};

const contrato = {
  id: "c1", unidadeId: "u1", unidade: "Ed. Sol - Apto 1", inquilinoId: "i1", inquilino: "Maria",
  telefone: "11988887777", temCpf: true, dataInicio: "2026-06-15", dataFim: null, ultimoReajusteEm: null,
};

const vazio: EntradaAvisos = { hoje: "2026-12-27", pagamentos: [], contratos: [], vagas: [] };

describe("gerarAvisos", () => {
  it("avisa atraso com prioridade máxima", () => {
    const avisos = gerarAvisos({
      ...vazio,
      pagamentos: [{ id: "p1", situacao: "atrasado", vencimento: "2026-12-10", emAberto: 1500, inquilino: "Maria", unidade: "Apto 1" }],
    }, prefs);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ tipo: "atraso", prioridade: 1 });
    expect(avisos[0].texto).toContain("17 dias");
  });

  it("avisa vencimento próximo só dentro do prazo configurado", () => {
    const pg = (venc: string) => ({ id: venc, situacao: "a_vencer" as const, vencimento: venc, emAberto: 1, inquilino: "A", unidade: "U" });
    const avisos = gerarAvisos({ ...vazio, pagamentos: [pg("2026-12-27"), pg("2026-12-30"), pg("2026-12-31")] }, prefs);
    expect(avisos.map((a) => a.id)).toEqual(["vencimento-2026-12-27", "vencimento-2026-12-30"]);
    expect(avisos[0].titulo).toContain("vence hoje");
  });

  it("não avisa o que está pago ou desligado", () => {
    const pagamentos = [{ id: "p1", situacao: "pago" as const, vencimento: "2026-12-10", emAberto: 0, inquilino: "A", unidade: "U" }];
    expect(gerarAvisos({ ...vazio, pagamentos }, prefs)).toHaveLength(0);
    const atrasado = [{ ...pagamentos[0], situacao: "atrasado" as const, emAberto: 10 }];
    expect(gerarAvisos({ ...vazio, pagamentos: atrasado }, { ...prefs, aviso_atraso: false })).toHaveLength(0);
  });

  it("avisa fim de contrato próximo e contrato vencido", () => {
    const proximo = gerarAvisos({ ...vazio, contratos: [{ ...contrato, dataFim: "2027-01-20" }] }, prefs);
    expect(proximo.find((a) => a.tipo === "fim_contrato")?.titulo).toContain("24 dias");
    const vencido = gerarAvisos({ ...vazio, contratos: [{ ...contrato, dataFim: "2026-12-01" }] }, prefs);
    expect(vencido.find((a) => a.tipo === "fim_contrato")?.titulo).toContain("venceu");
  });

  it("avisa aniversário e falta de reajuste", () => {
    const avisos = gerarAvisos({ ...vazio, contratos: [{ ...contrato, dataInicio: "2025-01-10" }] }, prefs);
    expect(avisos.find((a) => a.tipo === "aniversario")?.titulo).toContain("faz 2 anos em 14 dias");
    expect(avisos.find((a) => a.tipo === "reajuste")?.titulo).toContain("sem reajuste há 1 ano e 11 meses");
  });

  it("avisa cadastro incompleto e unidade vaga", () => {
    const avisos = gerarAvisos({
      ...vazio,
      contratos: [{ ...contrato, telefone: null, temCpf: false }],
      vagas: [{ unidadeId: "u2", unidade: "Apto 2", vagaDesde: "2026-10-01" }, { unidadeId: "u3", unidade: "Apto 3", vagaDesde: "2026-12-20" }],
    }, prefs);
    expect(avisos.find((a) => a.tipo === "cadastro_incompleto")?.titulo).toBe("Cadastro de Maria sem telefone e CPF");
    expect(avisos.filter((a) => a.tipo === "vago").map((a) => a.id)).toEqual(["vago-u2"]);
  });

  it("ordena por prioridade", () => {
    const avisos = gerarAvisos({
      ...vazio,
      contratos: [{ ...contrato, telefone: null }],
      pagamentos: [{ id: "p1", situacao: "atrasado", vencimento: "2026-12-10", emAberto: 1, inquilino: "M", unidade: "U" }],
    }, prefs);
    expect(avisos.map((a) => a.prioridade)).toEqual([...avisos.map((a) => a.prioridade)].sort());
    expect(avisos[0].tipo).toBe("atraso");
  });
});
