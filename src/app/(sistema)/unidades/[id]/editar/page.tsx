import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CampoDia } from "@/components/CampoDia";
import { Formulario } from "@/components/Formulario";
import { CabecalhoPagina, Campo, CampoMoeda, CampoTexto, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterUnidade } from "@/lib/dados/imoveis";
import { editarUnidade } from "../../../imoveis/acoes";

export const metadata: Metadata = { title: "Editar unidade" };

export default async function EditarUnidade({ params }: PageProps<"/unidades/[id]/editar">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const unidade = await obterUnidade(usuario.id, id).catch(() => null);
  if (!unidade) notFound();

  return (
    <div className="max-w-2xl">
      <CabecalhoPagina
        titulo={`Editar ${unidade.identificacao}`}
        voltar={{ href: `/unidades/${unidade.id}`, texto: unidade.identificacao }}
      />
      <Cartao>
        <Formulario acao={editarUnidade.bind(null, unidade.id)} textoBotao="Salvar alterações">
          <Campo rotulo="Identificação" name="identificacao" required maxLength={40} defaultValue={unidade.identificacao} />
          <CampoMoeda rotulo="Valor do aluguel" name="valor_aluguel" required defaultValue={unidade.valorAluguel}
            dica="Valor de referência para novos contratos. Não altera o contrato atual." />
          <CampoDia defaultValue={unidade.diaVencimento} />
          <CampoTexto rotulo="Observações" name="observacoes" maxLength={2000} defaultValue={unidade.observacoes ?? ""} />
        </Formulario>
      </Cartao>
    </div>
  );
}
