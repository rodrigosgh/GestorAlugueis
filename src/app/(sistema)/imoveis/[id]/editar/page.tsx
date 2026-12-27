import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Formulario } from "@/components/Formulario";
import { CabecalhoPagina, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterImovel } from "@/lib/dados/imoveis";
import { editarImovel } from "../../acoes";
import { CamposImovel } from "../../CamposImovel";

export const metadata: Metadata = { title: "Editar imóvel" };

export default async function EditarImovel({ params }: PageProps<"/imoveis/[id]/editar">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const imovel = await obterImovel(usuario.id, id).catch(() => null);
  if (!imovel) notFound();

  return (
    <div className="max-w-2xl">
      <CabecalhoPagina titulo="Editar imóvel" voltar={{ href: `/imoveis/${imovel.id}`, texto: imovel.nome }} />
      <Cartao>
        <Formulario acao={editarImovel.bind(null, imovel.id)} textoBotao="Salvar alterações">
          <CamposImovel imovel={imovel} />
        </Formulario>
      </Cartao>
    </div>
  );
}
