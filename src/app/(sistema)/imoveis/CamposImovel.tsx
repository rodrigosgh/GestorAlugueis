import { CampoSelecao, CampoTexto, Campo } from "@/components/ui";
import type { DetalheImovel } from "@/lib/dados/imoveis";
import { TIPOS_IMOVEL } from "@/lib/tipos";

export function CamposImovel({ imovel }: { imovel?: DetalheImovel }) {
  return (
    <>
      <Campo
        rotulo="Nome do imóvel"
        name="nome"
        required
        maxLength={100}
        defaultValue={imovel?.nome}
        placeholder="Ex.: Edifício Primavera"
        dica="Um nome fácil de reconhecer."
      />
      <CampoSelecao rotulo="Tipo" name="tipo" defaultValue={imovel?.tipo ?? "predio"} required>
        {Object.entries(TIPOS_IMOVEL).map(([valor, rotulo]) => (
          <option key={valor} value={valor}>
            {rotulo}
          </option>
        ))}
      </CampoSelecao>
      <Campo rotulo="Endereço" name="endereco" maxLength={200} defaultValue={imovel?.endereco ?? ""}
        placeholder="Rua, número, bairro" />
      <Campo rotulo="Cidade" name="cidade" maxLength={80} defaultValue={imovel?.cidade ?? ""} />
      <CampoTexto rotulo="Observações" name="observacoes" maxLength={2000}
        defaultValue={imovel?.observacoes ?? ""} />
    </>
  );
}
