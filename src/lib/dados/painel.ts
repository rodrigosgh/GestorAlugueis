import "server-only";
import { gerarAvisos } from "../avisos";
import { hoje } from "../datas";
import { criarClienteServidor } from "../supabase/servidor";
import type { Configuracao } from "./configuracoes";
import { listarContratos } from "./inquilinos";
import { pagamentosEmAberto } from "./pagamentos";

/** Unidades vagas e desde quando (fim do último contrato ou cadastro). */
async function unidadesVagas(donoId: string) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("unidades")
    .select("id, identificacao, criado_em, imoveis!inner(nome, arquivado), contratos(encerrado_em)")
    .eq("dono_id", donoId)
    .eq("arquivada", false)
    .eq("imoveis.arquivado", false);
  if (error) throw new Error("Não foi possível carregar as unidades.");
  return data
    .filter((u) => !(u.contratos ?? []).some((c) => !c.encerrado_em))
    .map((u) => {
      const saidas = (u.contratos ?? []).map((c) => c.encerrado_em!).sort();
      const imovel = u.imoveis as unknown as { nome: string };
      return {
        unidadeId: u.id,
        unidade: `${imovel.nome} - ${u.identificacao}`,
        vagaDesde: saidas.at(-1) ?? hoje(new Date(u.criado_em)),
      };
    });
}

/** Tudo o que o painel inicial precisa, já com os avisos calculados. */
export async function carregarPainel(donoId: string, config: Configuracao) {
  const dataHoje = hoje();
  const [emAberto, contratos, vagas] = await Promise.all([
    pagamentosEmAberto(donoId, config),
    listarContratos(donoId),
    unidadesVagas(donoId),
  ]);

  const avisos = gerarAvisos(
    {
      hoje: dataHoje,
      pagamentos: emAberto.map((p) => ({
        id: p.id,
        situacao: p.situacao,
        vencimento: p.vencimento,
        emAberto: p.emAberto,
        inquilino: p.inquilino.nome,
        unidade: `${p.imovel.nome} - ${p.unidade.identificacao}`,
      })),
      contratos: contratos.map((c) => ({
        id: c.id,
        unidadeId: c.unidade.id,
        unidade: `${c.imovel.nome} - ${c.unidade.identificacao}`,
        inquilinoId: c.inquilino.id,
        inquilino: c.inquilino.nome,
        telefone: c.inquilino.telefone,
        temCpf: c.inquilino.temCpf,
        dataInicio: c.dataInicio,
        dataFim: c.dataFim,
        ultimoReajusteEm: c.ultimoReajusteEm,
      })),
      vagas,
    },
    config,
  );

  return { avisos, emAberto, contratosAtivos: contratos.length, vagas: vagas.length };
}
