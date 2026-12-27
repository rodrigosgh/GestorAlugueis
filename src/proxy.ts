import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

// Páginas abertas a quem não está logado.
const ROTAS_PUBLICAS = ["/login", "/cadastro"];

/**
 * Executado antes de cada página: renova a sessão do Supabase e manda
 * para o login quem não estiver autenticado. A situação da conta e o
 * 2FA são conferidos no servidor (lib/auth.ts) e, de novo, no banco.
 */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesParaDefinir, cabecalhos) {
        for (const { name, value } of cookiesParaDefinir) {
          request.cookies.set(name, value);
        }
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of cookiesParaDefinir) {
          resposta.cookies.set(name, value, options);
        }
        for (const [chave, valor] of Object.entries(cabecalhos)) {
          resposta.headers.set(chave, valor);
        }
      },
    },
  });

  // getClaims valida a assinatura do token: não basta existir o cookie.
  const { data } = await supabase.auth.getClaims();
  const autenticado = Boolean(data?.claims);
  const rotaPublica = ROTAS_PUBLICAS.includes(request.nextUrl.pathname);

  if (!autenticado && !rotaPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const redirecionamento = NextResponse.redirect(url);
    for (const cookie of resposta.cookies.getAll()) {
      redirecionamento.cookies.set(cookie);
    }
    return redirecionamento;
  }
  return resposta;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icone|manifest.webmanifest|robots.txt|sw.js).*)",
  ],
};
