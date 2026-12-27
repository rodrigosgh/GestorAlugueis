import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus, Search, Users } from "lucide-react";
import { CabecalhoPagina, EstadoVazio, LinkBotao, estiloBotao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { indiceCpf } from "@/lib/cripto";
import { listarInquilinos } from "@/lib/dados/inquilinos";
import { tempoDecorrido } from "@/lib/datas";
import { formatarTelefone, somenteDigitos } from "@/lib/formatar";

export const metadata: Metadata = { title: "Inquilinos" };

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export default async function PaginaInquilinos({ searchParams }: PageProps<"/inquilinos">) {
  const usuario = await exigirUsuario();
  const parametros = await searchParams;
  const busca = typeof parametros.q === "string" ? parametros.q.trim().slice(0, 100) : "";
  const arquivados = parametros.arquivados === "1";
  const todos = await listarInquilinos(usuario.id, { arquivados });

  // Busca por nome, telefone ou CPF (o CPF é comparado pelo índice cifrado).
  const digitos = somenteDigitos(busca);
  const indice = digitos.length === 11 ? indiceCpf(digitos) : null;
  const termo = normalizar(busca);
  const inquilinos = busca
    ? todos.filter(
        (i) =>
          normalizar(i.nome).includes(termo) ||
          (digitos.length >= 4 && i.telefone?.includes(digitos)) ||
          (indice && i.cpfIndice === indice),
      )
    : todos;

  return (
    <>
      <CabecalhoPagina
        titulo={arquivados ? "Inquilinos arquivados" : "Inquilinos"}
        descricao={`${todos.length} cadastrado${todos.length === 1 ? "" : "s"}`}
        acao={
          !arquivados && (
            <LinkBotao href="/inquilinos/novo">
              <Plus aria-hidden className="size-5" /> Novo inquilino
            </LinkBotao>
          )
        }
      />

      {todos.length > 0 && (
        <form role="search" className="mb-5 flex gap-2">
          {arquivados && <input type="hidden" name="arquivados" value="1" />}
          <label htmlFor="busca" className="sr-only">Buscar inquilino</label>
          <input
            id="busca"
            name="q"
            type="search"
            defaultValue={busca}
            placeholder="Buscar por nome, telefone ou CPF"
            className="min-h-12 flex-1 rounded-xl border-2 border-borda bg-white px-4 text-base focus:border-marca focus:outline-none"
          />
          <button type="submit" className={estiloBotao("primario")}>
            <Search aria-hidden className="size-5" /> <span className="hidden sm:inline">Buscar</span>
          </button>
        </form>
      )}

      {todos.length === 0 ? (
        <EstadoVazio
          icone={Users}
          titulo={arquivados ? "Nenhum inquilino arquivado" : "Nenhum inquilino ainda"}
          texto={arquivados ? undefined : "O jeito mais fácil é abrir um apartamento vago e tocar em “Alugar”."}
          acao={!arquivados && <LinkBotao href="/imoveis" variante="secundario">Ir para os imóveis</LinkBotao>}
        />
      ) : inquilinos.length === 0 ? (
        <EstadoVazio icone={Search} titulo="Nenhum inquilino encontrado" texto={`Nada encontrado para “${busca}”.`} />
      ) : (
        <ul className="flex flex-col gap-3">
          {inquilinos.map((i) => (
            <li key={i.id}>
              <Link
                href={`/inquilinos/${i.id}`}
                className="flex items-center gap-4 rounded-2xl border border-borda bg-cartao p-4 shadow-sm hover:border-marca"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-marca-clara text-lg font-bold text-marca">
                  {i.nome.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold">{i.nome}</p>
                  {i.contratosAtivos.length ? (
                    i.contratosAtivos.map((c) => (
                      <p key={c.unidade + c.imovel} className="text-suave">
                        {c.imovel} - {c.unidade} · há {tempoDecorrido(c.dataInicio)}
                      </p>
                    ))
                  ) : (
                    <p className="text-suave">Sem contrato ativo</p>
                  )}
                  {i.telefone && <p className="text-suave">{formatarTelefone(i.telefone)}</p>}
                </div>
                <ChevronRight aria-hidden className="size-6 shrink-0 text-suave" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-center">
        <Link href={arquivados ? "/inquilinos" : "/inquilinos?arquivados=1"} className="font-bold text-marca underline">
          {arquivados ? "← Voltar aos inquilinos ativos" : "Ver inquilinos arquivados"}
        </Link>
      </p>
    </>
  );
}
