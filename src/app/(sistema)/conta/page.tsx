import type { Metadata } from "next";
import { Formulario } from "@/components/Formulario";
import { CabecalhoPagina, Campo, Cartao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { salvarNome } from "./acoes";
import { TrocarSenha } from "./TrocarSenha";
import { VerificacaoDuasEtapas } from "./VerificacaoDuasEtapas";

export const metadata: Metadata = { title: "Minha conta" };

export default async function PaginaConta() {
  const usuario = await exigirUsuario();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <CabecalhoPagina titulo="Minha conta" descricao={usuario.email} />

      <Cartao>
        <h2 className="mb-4 text-xl font-bold">Seus dados</h2>
        <Formulario acao={salvarNome}>
          <Campo rotulo="Nome" name="nome" defaultValue={usuario.nome} required maxLength={80} />
        </Formulario>
      </Cartao>

      <Cartao>
        <h2 className="mb-4 text-xl font-bold">Trocar senha</h2>
        <TrocarSenha />
      </Cartao>

      <Cartao>
        <h2 className="mb-4 text-xl font-bold">Verificação em duas etapas</h2>
        <VerificacaoDuasEtapas />
      </Cartao>
    </div>
  );
}
