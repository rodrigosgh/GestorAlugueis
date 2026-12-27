import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, LogOut } from "lucide-react";
import { ITEM_ADMIN, ITENS_MAIS } from "@/components/Navegacao";
import { CabecalhoPagina } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { sair } from "../../acoes-sessao";

export const metadata: Metadata = { title: "Mais opções" };

export default async function PaginaMais() {
  const usuario = await exigirUsuario();
  const itens = [...ITENS_MAIS, ...(usuario.master ? [ITEM_ADMIN] : [])];

  return (
    <>
      <CabecalhoPagina titulo="Mais opções" descricao={usuario.email} />
      <ul className="flex flex-col gap-3">
        {itens.map(({ href, texto, icone: Icone }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-16 items-center gap-4 rounded-2xl border border-borda bg-cartao px-5 text-lg font-bold shadow-sm hover:border-marca"
            >
              <Icone aria-hidden className="size-7 text-marca" />
              <span className="flex-1">{texto}</span>
              <ChevronRight aria-hidden className="size-6 text-suave" />
            </Link>
          </li>
        ))}
        <li>
          <form action={sair}>
            <button
              type="submit"
              className="flex min-h-16 w-full items-center gap-4 rounded-2xl border border-borda bg-cartao px-5 text-lg font-bold text-red-700 shadow-sm hover:border-red-700"
            >
              <LogOut aria-hidden className="size-7" />
              Sair
            </button>
          </form>
        </li>
      </ul>
    </>
  );
}
