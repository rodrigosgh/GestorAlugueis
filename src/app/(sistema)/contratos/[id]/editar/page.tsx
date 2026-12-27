import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CampoDia } from "@/components/CampoDia";
import { Formulario } from "@/components/Formulario";
import { Alerta, CabecalhoPagina, Campo, CampoMoeda, CampoTexto, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterContrato } from "@/lib/dados/inquilinos";
import { editarContrato } from "../../../inquilinos/acoes";

export const metadata: Metadata = { title: "Corrigir contrato" };

export default async function EditarContrato({ params }: PageProps<"/contratos/[id]/editar">) {
  const usuario = await exigirUsuario();
  const { id } = await params;
  const contrato = await obterContrato(usuario.id, id).catch(() => null);
  if (!contrato) notFound();

  return (
    <div className="max-w-2xl">
      <CabecalhoPagina
        titulo="Corrigir dados do contrato"
        descricao={`${contrato.inquilino.nome} · ${contrato.imovel.nome} - ${contrato.unidade.identificacao}`}
        voltar={{ href: `/unidades/${contrato.unidade.id}`, texto: contrato.unidade.identificacao }}
      />
      <Alerta tipo="info" className="mb-4">
        Para mudar o valor do aluguel, use <strong>Registrar reajuste</strong> na página do apartamento. Assim o
        histórico fica guardado.
      </Alerta>
      <Cartao>
        <Formulario acao={editarContrato.bind(null, contrato.id)} textoBotao="Salvar alterações">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Data de entrada" name="data_inicio" type="date" required defaultValue={contrato.dataInicio} />
            <Campo rotulo="Fim do contrato" name="data_fim" type="date" defaultValue={contrato.dataFim ?? ""} />
          </div>
          <CampoDia defaultValue={contrato.diaVencimento} />
          <CampoMoeda rotulo="Caução / depósito" name="caucao" defaultValue={contrato.caucao} />
          <CampoTexto rotulo="Observações" name="observacoes" maxLength={2000} defaultValue={contrato.observacoes ?? ""} />
        </Formulario>
      </Cartao>
    </div>
  );
}
