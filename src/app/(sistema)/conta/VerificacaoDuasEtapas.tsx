"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { Alerta, Botao, Campo, estiloBotao } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

type Estado =
  | { fase: "carregando" }
  | { fase: "desativado" }
  | { fase: "configurando"; fatorId: string; qrCode: string; segredo: string }
  | { fase: "ativado"; fatorId: string };

/**
 * Verificação em duas etapas (2FA) com aplicativo autenticador
 * (Google Authenticator, Microsoft Authenticator, Authy...).
 */
export function VerificacaoDuasEtapas() {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>({ fase: "carregando" });
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function carregar() {
    const { data } = await criarClienteNavegador().auth.mfa.listFactors();
    const ativo = data?.totp.find((f) => f.status === "verified");
    setEstado(ativo ? { fase: "ativado", fatorId: ativo.id } : { fase: "desativado" });
  }

  useEffect(() => {
    // Carrega a situação inicial do 2FA vinda do Supabase.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, []);

  async function iniciar() {
    setErro(null);
    setMensagem(null);
    setOcupado(true);
    const supabase = criarClienteNavegador();
    // Remove tentativas anteriores que não foram concluídas.
    const { data: fatores } = await supabase.auth.mfa.listFactors();
    for (const f of fatores?.all ?? []) {
      if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Gestor de Aluguéis",
      issuer: "Gestor de Aluguéis",
    });
    setOcupado(false);
    if (error || !data) return setErro("Não foi possível iniciar a configuração. Tente novamente.");
    setEstado({ fase: "configurando", fatorId: data.id, qrCode: data.totp.qr_code, segredo: data.totp.secret });
  }

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (estado.fase !== "configurando") return;
    const codigo = String(new FormData(evento.currentTarget).get("codigo") ?? "").replace(/\D/g, "");
    setErro(null);
    setOcupado(true);
    const { error } = await criarClienteNavegador().auth.mfa.challengeAndVerify({
      factorId: estado.fatorId,
      code: codigo,
    });
    setOcupado(false);
    if (error) return setErro("Código incorreto. Confira o aplicativo e digite o código atual.");
    setMensagem("Pronto! A partir de agora o sistema vai pedir o código ao entrar.");
    setEstado({ fase: "ativado", fatorId: estado.fatorId });
    router.refresh();
  }

  async function desativar() {
    if (estado.fase !== "ativado") return;
    setErro(null);
    setMensagem(null);
    setOcupado(true);
    const { error } = await criarClienteNavegador().auth.mfa.unenroll({ factorId: estado.fatorId });
    setOcupado(false);
    if (error) return setErro("Não foi possível desativar. Saia, entre de novo com o código e tente outra vez.");
    setMensagem("Verificação em duas etapas desativada.");
    setEstado({ fase: "desativado" });
    router.refresh();
  }

  if (estado.fase === "carregando") return <p className="text-suave">Carregando…</p>;

  return (
    <div className="flex flex-col gap-4">
      {estado.fase === "ativado" && (
        <>
          <Alerta tipo="sucesso" titulo="Ativada">
            Ao entrar, além da senha, o sistema pede o código do aplicativo autenticador.
          </Alerta>
          <Botao variante="secundario" onClick={desativar} disabled={ocupado} className="w-fit">
            <ShieldOff aria-hidden className="size-5" />
            Desativar
          </Botao>
        </>
      )}

      {estado.fase === "desativado" && (
        <>
          <p className="text-suave">
            Mais proteção para sua conta: mesmo que alguém descubra sua senha, não consegue entrar sem
            o código que aparece no seu celular.
          </p>
          <Botao onClick={iniciar} disabled={ocupado} className="w-fit">
            <ShieldCheck aria-hidden className="size-5" />
            Ativar verificação em duas etapas
          </Botao>
        </>
      )}

      {estado.fase === "configurando" && (
        <form onSubmit={confirmar} className="flex flex-col gap-4">
          <ol className="list-decimal space-y-2 pl-6">
            <li>Instale no celular um aplicativo autenticador (ex.: Google Authenticator).</li>
            <li>No aplicativo, toque em “adicionar” e leia o código abaixo com a câmera.</li>
            <li>Digite o código de 6 números que aparecer no aplicativo.</li>
          </ol>
          {/* QR Code gerado pelo Supabase (SVG em data URI). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={estado.qrCode}
            alt="QR Code para configurar o aplicativo autenticador"
            className="size-52 rounded-xl border border-borda bg-white p-2"
          />
          <p className="text-sm text-suave">
            Não consegue ler? Digite esta chave no aplicativo:{" "}
            <code className="break-all rounded bg-fundo px-1 font-mono">{estado.segredo}</code>
          </p>
          <Campo rotulo="Código do aplicativo" name="codigo" inputMode="numeric"
            autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required />
          <button type="submit" disabled={ocupado} className={estiloBotao("primario", "w-fit")}>
            {ocupado ? "Confirmando…" : "Confirmar e ativar"}
          </button>
        </form>
      )}

      {erro && <Alerta tipo="erro">{erro}</Alerta>}
      {mensagem && <Alerta tipo="sucesso">{mensagem}</Alerta>}
    </div>
  );
}
