import type { Metadata } from "next";
import { CamposInquilino } from "@/components/CamposInquilino";
import { Formulario } from "@/components/Formulario";
import { Alerta, CabecalhoPagina, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { criarInquilino } from "../acoes";

export const metadata: Metadata = { title: "Novo inquilino" };

export default async function NovoInquilino() {
  await exigirUsuario();
  return (
    <div className="max-w-2xl">
      <CabecalhoPagina titulo="Novo inquilino" voltar={{ href: "/inquilinos", texto: "Inquilinos" }} />
      <Alerta tipo="info" className="mb-4">
        Dica: para cadastrar o inquilino já com o contrato, abra o apartamento vago e toque em <strong>Alugar</strong>.
      </Alerta>
      <Cartao>
        <Formulario acao={criarInquilino} textoBotao="Salvar inquilino">
          <CamposInquilino />
        </Formulario>
      </Cartao>
    </div>
  );
}
