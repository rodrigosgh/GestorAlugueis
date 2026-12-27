import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CampoDia } from "@/components/CampoDia";
import { Formulario } from "@/components/Formulario";
import { CabecalhoPagina, Campo, CampoMoeda, CampoTexto, Cartao, estiloBotao, juntar } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterImovel } from "@/lib/dados/imoveis";
import { termoUnidade } from "@/lib/tipos";
import { criarUnidade, criarUnidadesEmLote } from "../../../acoes";

export const metadata: Metadata = { title: "Adicionar unidade" };

export default async function NovaUnidade({ params, searchParams }: PageProps<"/imoveis/[id]/unidades/nova">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const varios = (await searchParams).modo === "varios";
  const imovel = await obterImovel(usuario.id, id).catch(() => null);
  if (!imovel) notFound();

  const termo = termoUnidade(imovel.tipo);
  const termoPlural = termoUnidade(imovel.tipo, true);
  const ultima = imovel.unidades.at(-1);
  const apartamento = imovel.tipo === "predio" || imovel.tipo === "condominio";

  const abas = [
    { href: `/imoveis/${id}/unidades/nova`, texto: `Um ${termo}`, ativa: !varios },
    { href: `/imoveis/${id}/unidades/nova?modo=varios`, texto: `Vários de uma vez`, ativa: varios },
  ];

  return (
    <div className="max-w-2xl">
      <CabecalhoPagina titulo={`Adicionar ${termo}`} voltar={{ href: `/imoveis/${id}`, texto: imovel.nome }} />

      <nav aria-label="Forma de cadastro" className="mb-4 grid grid-cols-2 gap-2">
        {abas.map((aba) => (
          <Link
            key={aba.href}
            href={aba.href}
            aria-current={aba.ativa ? "page" : undefined}
            className={juntar(estiloBotao(aba.ativa ? "primario" : "secundario"), "w-full")}
          >
            {aba.texto}
          </Link>
        ))}
      </nav>

      <Cartao>
        {varios ? (
          <Formulario acao={criarUnidadesEmLote.bind(null, id)} textoBotao={`Cadastrar ${termoPlural}`}>
            <p className="text-suave">
              Exemplo: prefixo <strong>Apto</strong>, de <strong>101</strong> até <strong>108</strong> cria
              Apto 101, Apto 102 … Apto 108, todos com o mesmo aluguel. Depois dá para ajustar cada um.
            </p>
            <Campo rotulo="Prefixo" name="prefixo" defaultValue={apartamento ? "Apto" : ""} maxLength={20}
              dica="Texto antes do número. Pode deixar em branco." />
            <div className="grid grid-cols-2 gap-4">
              <Campo rotulo="Do número" name="inicio" type="number" inputMode="numeric" min={0} required defaultValue={101} />
              <Campo rotulo="Até o número" name="fim" type="number" inputMode="numeric" min={0} required defaultValue={104} />
            </div>
            <CampoMoeda rotulo="Valor do aluguel" name="valor_aluguel" required defaultValue={ultima?.valorAluguel} />
            <CampoDia defaultValue={ultima?.diaVencimento} />
          </Formulario>
        ) : (
          <Formulario
            acao={criarUnidade.bind(null, id)}
            textoBotao="Salvar"
            limparAoSalvar
            rodape={
              <button type="submit" name="continuar" value="1" className={estiloBotao("secundario")}>
                Salvar e cadastrar outro
              </button>
            }
          >
            <Campo rotulo="Identificação" name="identificacao" required maxLength={40}
              placeholder={apartamento ? "Ex.: Apto 101" : "Ex.: Casa dos fundos"} autoFocus />
            <CampoMoeda rotulo="Valor do aluguel" name="valor_aluguel" required defaultValue={ultima?.valorAluguel}
              dica="Valor de referência. Cada contrato pode ter o seu valor." />
            <CampoDia defaultValue={ultima?.diaVencimento} />
            <CampoTexto rotulo="Observações" name="observacoes" maxLength={2000}
              placeholder="Ex.: 2 quartos, com garagem" />
          </Formulario>
        )}
      </Cartao>
    </div>
  );
}
