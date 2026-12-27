import type { Metadata } from "next";
import Link from "next/link";
import { Archive, Building2, ChevronRight, Home, MapPin, Plus, Store } from "lucide-react";
import { CabecalhoPagina, EstadoVazio, LinkBotao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { listarImoveis } from "@/lib/dados/imoveis";
import { plural } from "@/lib/formatar";
import { TIPOS_IMOVEL, termoUnidade } from "@/lib/tipos";

export const metadata: Metadata = { title: "Imóveis" };

const ICONE = { predio: Building2, condominio: Building2, casa: Home, comercial: Store, outro: Building2 };

export default async function PaginaImoveis({ searchParams }: PageProps<"/imoveis">) {
  const usuario = await exigirUsuario();
  const arquivados = (await searchParams).arquivados === "1";
  const imoveis = await listarImoveis(usuario.id, { arquivados });

  return (
    <>
      <CabecalhoPagina
        titulo={arquivados ? "Imóveis arquivados" : "Imóveis"}
        descricao={arquivados ? "Imóveis que você não usa mais." : "Seus imóveis e a ocupação de cada um."}
        acao={
          !arquivados && (
            <LinkBotao href="/imoveis/novo">
              <Plus aria-hidden className="size-5" />
              Novo imóvel
            </LinkBotao>
          )
        }
      />

      {imoveis.length === 0 ? (
        arquivados ? (
          <EstadoVazio icone={Archive} titulo="Nenhum imóvel arquivado" />
        ) : (
          <EstadoVazio
            icone={Building2}
            titulo="Cadastre seu primeiro imóvel"
            texto="Comece pelo prédio, condomínio ou casa. Depois você adiciona os apartamentos e os inquilinos."
            acao={<LinkBotao href="/imoveis/novo"><Plus aria-hidden className="size-5" />Novo imóvel</LinkBotao>}
          />
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {imoveis.map((imovel) => {
            const Icone = ICONE[imovel.tipo];
            const vagas = imovel.totalUnidades - imovel.ocupadas;
            const percentual = imovel.totalUnidades ? Math.round((imovel.ocupadas / imovel.totalUnidades) * 100) : 0;
            return (
              <li key={imovel.id}>
                <Link
                  href={`/imoveis/${imovel.id}`}
                  className="flex h-full flex-col gap-3 rounded-2xl border border-borda bg-cartao p-5 shadow-sm transition-colors hover:border-marca"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-marca-clara text-marca">
                      <Icone aria-hidden className="size-7" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xl font-bold">{imovel.nome}</p>
                      <p className="text-suave">{TIPOS_IMOVEL[imovel.tipo]}</p>
                    </div>
                    <ChevronRight aria-hidden className="mt-3 size-6 text-suave" />
                  </div>
                  {(imovel.endereco || imovel.cidade) && (
                    <p className="flex items-start gap-1.5 text-suave">
                      <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
                      {[imovel.endereco, imovel.cidade].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <div className="mt-auto">
                    {imovel.totalUnidades === 0 ? (
                      <p className="font-bold text-amber-800">
                        Nenhum {termoUnidade(imovel.tipo)} cadastrado
                      </p>
                    ) : (
                      <>
                        <p className="font-bold">
                          {imovel.ocupadas} de {plural(imovel.totalUnidades, termoUnidade(imovel.tipo), termoUnidade(imovel.tipo, true))} alugados
                          {vagas > 0 && <span className="text-suave"> · {vagas} vago{vagas > 1 && "s"}</span>}
                        </p>
                        <div className="mt-2 h-3 overflow-hidden rounded-full bg-gray-200" aria-hidden>
                          <div className="h-full rounded-full bg-green-600" style={{ width: `${percentual}%` }} />
                        </div>
                      </>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-8 text-center">
        <Link href={arquivados ? "/imoveis" : "/imoveis?arquivados=1"} className="font-bold text-marca underline">
          {arquivados ? "← Voltar aos imóveis ativos" : "Ver imóveis arquivados"}
        </Link>
      </p>
    </>
  );
}
