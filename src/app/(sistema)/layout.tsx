import Link from "next/link";
import { Building2, LogOut } from "lucide-react";
import { NavegacaoInferior, NavegacaoSuperior } from "@/components/Navegacao";
import { exigirUsuario } from "@/lib/auth";
import { sair } from "../acoes-sessao";

export default async function LayoutSistema({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuario();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-borda bg-cartao/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/painel" className="flex items-center gap-2 text-lg font-bold text-marca">
            <Building2 aria-hidden className="size-7" />
            Gestor de Aluguéis
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-suave sm:inline">Olá, {usuario.nome.split(" ")[0]}</span>
            <form action={sair}>
              <button
                type="submit"
                className="flex min-h-11 items-center gap-2 rounded-xl px-3 font-bold text-suave hover:bg-red-50 hover:text-red-700"
              >
                <LogOut aria-hidden className="size-5" />
                Sair
              </button>
            </form>
          </div>
          <div className="w-full">
            <NavegacaoSuperior master={usuario.master} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <NavegacaoInferior />
    </>
  );
}
