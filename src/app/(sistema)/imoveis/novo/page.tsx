import type { Metadata } from "next";
import { Formulario } from "@/components/Formulario";
import { CabecalhoPagina, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { criarImovel } from "../acoes";
import { CamposImovel } from "../CamposImovel";

export const metadata: Metadata = { title: "Novo imóvel" };

export default async function NovoImovel() {
  await exigirUsuario();
  return (
    <div className="max-w-2xl">
      <CabecalhoPagina titulo="Novo imóvel" voltar={{ href: "/imoveis", texto: "Imóveis" }}
        descricao="Depois de salvar, você cadastra os apartamentos dele." />
      <Cartao>
        <Formulario acao={criarImovel} textoBotao="Salvar imóvel">
          <CamposImovel />
        </Formulario>
      </Cartao>
    </div>
  );
}
