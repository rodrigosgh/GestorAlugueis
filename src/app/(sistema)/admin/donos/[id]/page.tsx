import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { CartoesResumo } from "@/components/CartoesResumo";
import { SeloSituacao } from "@/components/SeloSituacao";
import { Alerta, CabecalhoPagina, Cartao } from "@/components/ui";
import { exigirMaster } from "@/lib/auth";
import { auditoriaDoDono, resumoDosDonos } from "@/lib/dados/admin";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { listarImoveis } from "@/lib/dados/imoveis";
import { listarInquilinos } from "@/lib/dados/inquilinos";
import { pagamentosDoMes } from "@/lib/dados/pagamentos";
import { hoje, inicioDoMes } from "@/lib/datas";
import { formatarData, formatarMoeda, nomeDoMes } from "@/lib/formatar";
import { resumir } from "@/lib/linhas";

export const metadata: Metadata = { title: "Dados do dono" };

const ACOES: Record<string, string> = {
  insert: "criou", update: "alterou", delete: "excluiu", situacao: "mudou a situação de",
};

export default async function PaginaDono({ params }: PageProps<"/admin/donos/[id]">) {
  await exigirMaster();
  const { id } = await params;
  const dono = (await resumoDosDonos()).find((d) => d.id === id);
  if (!dono) notFound();

  const dataHoje = hoje();
  const mes = inicioDoMes(dataHoje);
  const config = await obterConfiguracao(id);
  const [imoveis, inquilinos, pagamentos, auditoria] = await Promise.all([
    listarImoveis(id),
    listarInquilinos(id),
    pagamentosDoMes(id, mes, config, { incluirAtrasadosAnteriores: true }),
    auditoriaDoDono(id),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo={dono.nome} descricao={dono.email} voltar={{ href: "/admin", texto: "Administração" }} />
      <Alerta tipo="info" titulo="Modo de consulta">
        <span className="inline-flex items-center gap-1"><Eye aria-hidden className="size-4" /> Você vê os dados deste dono, mas
        não pode alterá-los. CPFs aparecem mascarados.</span>
      </Alerta>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{nomeDoMes(mes)}</h2>
        <CartoesResumo resumo={resumir(pagamentos.doMes, pagamentos.anteriores, dataHoje)} />
      </section>

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Imóveis ({imoveis.length})</h2>
        <ul className="divide-y divide-borda">
          {imoveis.map((i) => (
            <li key={i.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-bold">{i.nome}</span>
              <span className="text-suave">{i.ocupadas} de {i.totalUnidades} alugadas</span>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Cobranças do mês</h2>
        <ul className="divide-y divide-borda">
          {[...pagamentos.anteriores, ...pagamentos.doMes].map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{p.imovel.nome} - {p.unidade.identificacao} · {p.inquilino.nome}</span>
              <span className="flex items-center gap-2">
                {formatarMoeda(p.emAberto || p.valorPago || p.valorTotal)} <SeloSituacao situacao={p.situacao} />
              </span>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Inquilinos ({inquilinos.length})</h2>
        <ul className="divide-y divide-borda">
          {inquilinos.map((i) => (
            <li key={i.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-bold">{i.nome}</span>
              <span className="text-suave">CPF {i.cpfFinal ? `***.***.***-${i.cpfFinal}` : "não informado"}</span>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao>
        <h2 className="mb-3 text-xl font-bold">Últimas alterações</h2>
        {auditoria.length === 0 ? <p className="text-suave">Nada registrado.</p> : (
          <ul className="divide-y divide-borda">
            {auditoria.map((a) => (
              <li key={a.id} className="py-2 text-suave">
                {formatarData(a.criado_em)} · {a.usuario_id === id ? "o dono" : "a administração"} {ACOES[a.acao] ?? a.acao} {a.tabela}
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}
