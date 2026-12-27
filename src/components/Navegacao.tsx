"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  Home,
  Menu,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { juntar } from "./ui";

interface Item {
  href: string;
  texto: string;
  icone: LucideIcon;
}

const PRINCIPAIS: Item[] = [
  { href: "/painel", texto: "Início", icone: Home },
  { href: "/imoveis", texto: "Imóveis", icone: Building2 },
  { href: "/inquilinos", texto: "Inquilinos", icone: Users },
  { href: "/pagamentos", texto: "Pagamentos", icone: Wallet },
];

const SECUNDARIOS: Item[] = [
  { href: "/relatorios", texto: "Relatórios", icone: BarChart3 },
  { href: "/configuracoes", texto: "Ajustes", icone: Settings },
  { href: "/conta", texto: "Minha conta", icone: UserRound },
];

const ADMIN: Item = { href: "/admin", texto: "Administração", icone: ShieldCheck };

function ativo(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Barra superior (computador) com todos os itens. */
export function NavegacaoSuperior({ master }: { master: boolean }) {
  const pathname = usePathname();
  const itens = [...PRINCIPAIS, ...SECUNDARIOS, ...(master ? [ADMIN] : [])];
  return (
    <nav aria-label="Menu principal" className="hidden md:block">
      <ul className="flex flex-wrap gap-1">
        {itens.map(({ href, texto, icone: Icone }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={ativo(pathname, href) ? "page" : undefined}
              className={juntar(
                "flex min-h-11 items-center gap-2 rounded-xl px-3 font-bold transition-colors",
                ativo(pathname, href)
                  ? "bg-marca text-white"
                  : "text-texto hover:bg-marca-clara hover:text-marca",
              )}
            >
              <Icone aria-hidden className="size-5" />
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Barra inferior (celular): os 4 itens principais + "Mais". */
export function NavegacaoInferior() {
  const pathname = usePathname();
  const maisAtivo = ["/mais", ...SECUNDARIOS.map((i) => i.href), ADMIN.href].some((h) =>
    ativo(pathname, h),
  );
  const itens: (Item & { atual: boolean })[] = [
    ...PRINCIPAIS.map((i) => ({ ...i, atual: ativo(pathname, i.href) })),
    { href: "/mais", texto: "Mais", icone: Menu, atual: maisAtivo },
  ];
  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-borda bg-cartao pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="grid grid-cols-5">
        {itens.map(({ href, texto, icone: Icone, atual }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={atual ? "page" : undefined}
              className={juntar(
                "flex h-[4.75rem] flex-col items-center justify-center gap-1 text-sm font-bold",
                atual ? "text-marca" : "text-suave",
              )}
            >
              <span
                className={juntar(
                  "flex h-8 w-14 items-center justify-center rounded-full",
                  atual && "bg-marca-clara",
                )}
              >
                <Icone aria-hidden className="size-6" />
              </span>
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const ITENS_MAIS = SECUNDARIOS;
export const ITEM_ADMIN = ADMIN;
