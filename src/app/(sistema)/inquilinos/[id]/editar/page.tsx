import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CamposInquilino } from "@/components/CamposInquilino";
import { Formulario } from "@/components/Formulario";
import { CabecalhoPagina, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterInquilino } from "@/lib/dados/inquilinos";
import { editarInquilino } from "../../acoes";

export const metadata: Metadata = { title: "Editar inquilino" };

export default async function EditarInquilino({ params }: PageProps<"/inquilinos/[id]/editar">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const inquilino = await obterInquilino(usuario.id, id).catch(() => null);
  if (!inquilino) notFound();

  return (
    <div className="max-w-2xl">
      <CabecalhoPagina titulo="Editar inquilino" voltar={{ href: `/inquilinos/${id}`, texto: inquilino.nome }} />
      <Cartao>
        <Formulario acao={editarInquilino.bind(null, id)} textoBotao="Salvar alterações">
          <CamposInquilino inquilino={inquilino} />
        </Formulario>
      </Cartao>
    </div>
  );
}
