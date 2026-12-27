import { cifrar, decifrar } from "@/lib/cripto";

export const dynamic = "force-dynamic";

/**
 * Verificação de funcionamento (sem dados): confirma que a chave de
 * criptografia está configurada e válida. Responde só "ok" ou "erro".
 */
export function GET() {
  let ok = false;
  try {
    ok = decifrar(cifrar("teste")) === "teste";
  } catch {
    ok = false;
  }
  return new Response(ok ? "ok" : "erro", {
    status: ok ? 200 : 503,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
