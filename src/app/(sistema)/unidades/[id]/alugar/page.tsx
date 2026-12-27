import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CampoDia } from "@/components/CampoDia";
import { CamposInquilino } from "@/components/CamposInquilino";
import { Formulario } from "@/components/Formulario";
import {
  CabecalhoPagina,
  Campo,
  CampoMoeda,
  CampoSelecao,
  CampoTexto,
  Cartao,
  estiloBotao,
  juntar,
} from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { hoje } from "@/lib/datas";
import { obterUnidade } from "@/lib/dados/imoveis";
import { contratosDaUnidade, opcoesDeInquilino } from "@/lib/dados/inquilinos";
import { alugarUnidade } from "../../../inquilinos/acoes";

export const metadata: Metadata = { title: "Alugar" };

export default async function AlugarUnidade({ params, searchParams }: PageProps<"/unidades/[id]/alugar">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const existente = (await searchParams).modo === "existente";
  const unidade = await obterUnidade(usuario.id, id).catch(() => null);
  if (!unidade) notFound();

  const contratos = await contratosDaUnidade(usuario.id, id);
  if (contratos.some((c) => !c.encerradoEm)) redirect(`/unidades/${id}`);
  const inquilinos = existente ? await opcoesDeInquilino(usuario.id) : [];

  const abas = [
    { href: `/unidades/${id}/alugar`, texto: "Inquilino novo", ativa: !existente },
    { href: `/unidades/${id}/alugar?modo=existente`, texto: "Já cadastrado", ativa: existente },
  ];

  return (
    <div className="max-w-2xl">
      <CabecalhoPagina
        titulo={`Alugar ${unidade.identificacao}`}
        descricao={unidade.imovel.nome}
        voltar={{ href: `/unidades/${id}`, texto: unidade.identificacao }}
      />

      <nav aria-label="Inquilino" className="mb-4 grid grid-cols-2 gap-2">
        {abas.map((aba) => (
          <Link key={aba.href} href={aba.href} aria-current={aba.ativa ? "page" : undefined}
            className={juntar(estiloBotao(aba.ativa ? "primario" : "secundario"), "w-full")}>
            {aba.texto}
          </Link>
        ))}
      </nav>

      <Formulario acao={alugarUnidade.bind(null, id)} textoBotao="Salvar contrato" className="flex flex-col gap-6">
        <input type="hidden" name="modo" value={existente ? "existente" : "novo"} />
        <Cartao className="flex flex-col gap-5">
          <h2 className="text-xl font-bold">1. Quem vai morar</h2>
          {existente ? (
            inquilinos.length ? (
              <CampoSelecao rotulo="Inquilino" name="inquilino_id" required defaultValue="">
                <option value="" disabled>Escolha…</option>
                {inquilinos.map((i) => (
                  <option key={i.id} value={i.id}>{i.nome}</option>
                ))}
              </CampoSelecao>
            ) : (
              <p className="text-suave">Nenhum inquilino cadastrado. Use a opção “Inquilino novo”.</p>
            )
          ) : (
            <CamposInquilino />
          )}
        </Cartao>

        <Cartao className="flex flex-col gap-5">
          <h2 className="text-xl font-bold">2. Contrato</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Data de entrada" name="data_inicio" type="date" required defaultValue={hoje()} />
            <Campo rotulo="Fim do contrato" name="data_fim" type="date" dica="Deixe em branco se não tiver prazo." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoMoeda rotulo="Valor do aluguel" name="valor_aluguel" required defaultValue={unidade.valorAluguel} />
            <CampoDia defaultValue={unidade.diaVencimento} />
          </div>
          <CampoMoeda rotulo="Caução / depósito" name="caucao" dica="Opcional." />
          <CampoSelecao rotulo="Controlar pagamentos a partir de" name="controle" defaultValue="mes_atual"
            dica="Para inquilinos antigos, escolha “este mês” para não aparecerem meses passados como atrasados.">
            <option value="mes_atual">Este mês</option>
            <option value="inicio">A data de entrada</option>
          </CampoSelecao>
          <CampoTexto rotulo="Observações do contrato" name="observacoes" maxLength={2000} />
        </Cartao>
      </Formulario>
    </div>
  );
}
