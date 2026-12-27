import type { Metadata } from "next";
import { Formulario } from "@/components/Formulario";
import { CabecalhoPagina, Campo, CampoTexto, Cartao, Interruptor } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { montarMensagem } from "@/lib/cobranca";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { salvarConfiguracao } from "./acoes";

export const metadata: Metadata = { title: "Ajustes" };

function CampoNumero({ rotulo, name, valor, min, max, sufixo }: { rotulo: string; name: string; valor: number; min: number; max: number; sufixo: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 pl-2">
      <label htmlFor={`campo-${name}`} className="font-bold">{rotulo}</label>
      <input id={`campo-${name}`} name={name} type="number" inputMode="numeric" min={min} max={max} defaultValue={valor} required
        className="min-h-12 w-24 rounded-xl border-2 border-borda bg-white px-3 text-center text-lg focus:border-marca focus:outline-none" />
      <span className="text-suave">{sufixo}</span>
    </div>
  );
}

export default async function PaginaConfiguracoes() {
  const usuario = await exigirUsuario();
  const c = await obterConfiguracao(usuario.id);
  const exemplo = montarMensagem(c.mensagem_cobranca, {
    nome: "Maria Souza", mes: "janeiro/2027", imovel: "Edifício Primavera", unidade: "Apto 101",
    valor: "R$ 1.500,00", vencimento: "10/01/2027", pix: c.chave_pix,
  });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <CabecalhoPagina titulo="Ajustes" descricao="Como o sistema calcula atrasos, quais avisos mostrar e a mensagem de cobrança." />

      <Formulario acao={salvarConfiguracao} textoBotao="Salvar ajustes" className="flex flex-col gap-6">
        <Cartao className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Atraso: multa e juros</h2>
          <p className="text-suave">Opcional. Quando ligado, o valor em atraso já aparece com multa e juros calculados.</p>
          <Interruptor name="cobrar_multa" defaultChecked={c.cobrar_multa} rotulo="Cobrar multa por atraso"
            dica="Valor único, cobrado uma vez quando o aluguel atrasa." />
          <CampoNumero rotulo="Multa de" name="multa_percentual" valor={c.multa_percentual} min={0} max={20} sufixo="% do valor" />
          <Interruptor name="cobrar_juros" defaultChecked={c.cobrar_juros} rotulo="Cobrar juros por atraso"
            dica="Proporcional aos dias de atraso." />
          <CampoNumero rotulo="Juros de" name="juros_mensal_percentual" valor={c.juros_mensal_percentual} min={0} max={10} sufixo="% ao mês" />
          <CampoNumero rotulo="Tolerância de" name="dias_carencia" valor={c.dias_carencia} min={0} max={30}
            sufixo="dias sem multa e juros" />
        </Cartao>

        <Cartao className="flex flex-col gap-4">
          <h2 id="avisos" className="scroll-mt-28 text-xl font-bold">Avisos no painel</h2>
          <p className="text-suave">Escolha o que o sistema deve lembrar você.</p>
          <Interruptor name="aviso_atraso" defaultChecked={c.aviso_atraso} rotulo="Aluguel atrasado" />
          <Interruptor name="aviso_vencimento" defaultChecked={c.aviso_vencimento} rotulo="Aluguel perto de vencer" />
          <CampoNumero rotulo="Avisar" name="aviso_vencimento_dias" valor={c.aviso_vencimento_dias} min={1} max={15} sufixo="dias antes" />
          <Interruptor name="aviso_fim_contrato" defaultChecked={c.aviso_fim_contrato} rotulo="Contrato perto do fim" />
          <CampoNumero rotulo="Avisar" name="aviso_fim_contrato_dias" valor={c.aviso_fim_contrato_dias} min={7} max={180} sufixo="dias antes" />
          <Interruptor name="aviso_aniversario" defaultChecked={c.aviso_aniversario} rotulo="Aniversário do contrato"
            dica="Avisa 30 dias antes de o contrato completar mais um ano." />
          <Interruptor name="aviso_reajuste" defaultChecked={c.aviso_reajuste} rotulo="Muito tempo sem reajuste" />
          <CampoNumero rotulo="Depois de" name="aviso_reajuste_meses" valor={c.aviso_reajuste_meses} min={6} max={36} sufixo="meses sem reajuste" />
          <Interruptor name="aviso_vago" defaultChecked={c.aviso_vago} rotulo="Apartamento vago há muito tempo" />
          <CampoNumero rotulo="Depois de" name="aviso_vago_dias" valor={c.aviso_vago_dias} min={7} max={365} sufixo="dias vago" />
          <Interruptor name="aviso_cadastro_incompleto" defaultChecked={c.aviso_cadastro_incompleto}
            rotulo="Cadastro de inquilino incompleto" dica="Sem telefone ou sem CPF." />
        </Cartao>

        <Cartao className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Mensagem de cobrança (WhatsApp)</h2>
          <Campo rotulo="Sua chave Pix" name="chave_pix" maxLength={120} defaultValue={c.chave_pix ?? ""}
            dica="Opcional. Aparece na mensagem para facilitar o pagamento." />
          <CampoTexto rotulo="Mensagem" name="mensagem_cobranca" rows={5} maxLength={1000} defaultValue={c.mensagem_cobranca}
            dica="Palavras entre chaves são trocadas automaticamente: {nome} {mes} {imovel} {unidade} {valor} {vencimento} {pix}" />
          <div className="rounded-xl bg-green-50 p-4 text-green-950">
            <p className="mb-1 text-sm font-bold uppercase tracking-wide">Como o inquilino recebe (exemplo)</p>
            <p className="whitespace-pre-line">{exemplo}</p>
          </div>
        </Cartao>
      </Formulario>
    </div>
  );
}
