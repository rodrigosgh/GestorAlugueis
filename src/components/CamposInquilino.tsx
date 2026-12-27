import type { DetalheInquilino } from "@/lib/dados/inquilinos";
import { formatarCpf, formatarTelefone } from "@/lib/formatar";
import { Campo, CampoTexto } from "./ui";

export function CamposInquilino({ inquilino, obrigatorio = true }: { inquilino?: DetalheInquilino; obrigatorio?: boolean }) {
  return (
    <>
      <Campo rotulo="Nome completo" name="nome" required={obrigatorio} maxLength={120} defaultValue={inquilino?.nome}
        autoComplete="off" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Telefone (WhatsApp)" name="telefone" type="tel" inputMode="tel" placeholder="(11) 98888-7777"
          defaultValue={inquilino?.telefone ? formatarTelefone(inquilino.telefone) : ""} autoComplete="off" />
        <Campo rotulo="E-mail" name="email" type="email" maxLength={254} defaultValue={inquilino?.email ?? ""}
          autoComplete="off" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="CPF" name="cpf" inputMode="numeric" placeholder="000.000.000-00" maxLength={14}
          defaultValue={inquilino?.cpf ? formatarCpf(inquilino.cpf) : ""} autoComplete="off"
          dica="Guardado de forma criptografada." />
        <Campo rotulo="RG" name="rg" maxLength={20} defaultValue={inquilino?.rg ?? ""} autoComplete="off"
          dica="Guardado de forma criptografada." />
      </div>
      <fieldset className="flex flex-col gap-4 rounded-xl border border-borda p-4">
        <legend className="px-1 font-bold">Contato de emergência</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome" name="contato_emergencia_nome" maxLength={120}
            defaultValue={inquilino?.contatoEmergenciaNome ?? ""} autoComplete="off" />
          <Campo rotulo="Telefone" name="contato_emergencia_telefone" type="tel" inputMode="tel"
            defaultValue={inquilino?.contatoEmergenciaTelefone ? formatarTelefone(inquilino.contatoEmergenciaTelefone) : ""}
            autoComplete="off" />
        </div>
      </fieldset>
      <CampoTexto rotulo="Observações" name="observacoes" maxLength={2000} defaultValue={inquilino?.observacoes ?? ""} />
    </>
  );
}
