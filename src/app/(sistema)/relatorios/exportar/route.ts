import { exigirUsuario } from "@/lib/auth";
import { gerarCsv } from "@/lib/csv";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { cobrancasDoAno } from "@/lib/dados/relatorios";
import { ROTULO_SITUACAO } from "@/lib/cobranca";
import { formatarData } from "@/lib/formatar";
import { FORMAS_PAGAMENTO } from "@/lib/tipos";

/** Exporta as cobranças do ano em CSV (abre no Excel). */
export async function GET(request: Request) {
  const usuario = await exigirUsuario();
  const anoTexto = new URL(request.url).searchParams.get("ano") ?? "";
  const ano = /^\d{4}$/.test(anoTexto) ? Number(anoTexto) : new Date().getFullYear();
  if (ano < 2000 || ano > 2100) return new Response("Ano inválido.", { status: 400 });

  const config = await obterConfiguracao(usuario.id);
  const linhas = await cobrancasDoAno(usuario.id, ano, config);
  const csv = gerarCsv(
    ["Mês", "Imóvel", "Unidade", "Inquilino", "Vencimento", "Valor do mês", "Multa e juros", "Recebido", "Data do pagamento", "Forma", "Em aberto", "Situação"],
    linhas.map((l) => [
      l.competencia.slice(0, 7),
      l.imovel,
      l.unidade,
      l.inquilino,
      formatarData(l.vencimento),
      l.valorTotal,
      l.encargos,
      l.valorPago,
      l.pagoEm ? formatarData(l.pagoEm) : "",
      l.forma ? FORMAS_PAGAMENTO[l.forma] : "",
      l.emAberto,
      ROTULO_SITUACAO[l.situacao],
    ]),
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="alugueis-${ano}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
