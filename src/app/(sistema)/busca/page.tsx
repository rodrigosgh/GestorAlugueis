import type { Metadata } from "next";
import Link from "next/link";
import { Building2, DoorOpen, Search, UserRound } from "lucide-react";
import { CabecalhoPagina, EstadoVazio, estiloBotao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { indiceCpf } from "@/lib/cripto";
import { listarImoveis } from "@/lib/dados/imoveis";
import { listarInquilinos } from "@/lib/dados/inquilinos";
import { formatarTelefone, somenteDigitos } from "@/lib/formatar";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Busca" };

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export default async function PaginaBusca({ searchParams }: PageProps<"/busca">) {
  const usuario = await exigirUsuario();
  const q = (await searchParams).q;
  const busca = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const termo = normalizar(busca);
  const digitos = somenteDigitos(busca);

  let resultados: { imoveis: Awaited<ReturnType<typeof listarImoveis>>; unidades: { id: string; nome: string }[]; inquilinos: Awaited<ReturnType<typeof listarInquilinos>> } = {
    imoveis: [], unidades: [], inquilinos: [],
  };

  if (busca) {
    const supabase = await criarClienteServidor();
    const [imoveis, inquilinos, { data: unidades }] = await Promise.all([
      listarImoveis(usuario.id),
      listarInquilinos(usuario.id),
      supabase.from("unidades").select("id, identificacao, imoveis(nome)").eq("dono_id", usuario.id).eq("arquivada", false),
    ]);
    const indice = digitos.length === 11 ? indiceCpf(digitos) : null;
    resultados = {
      imoveis: imoveis.filter((i) => normalizar(`${i.nome} ${i.endereco ?? ""} ${i.cidade ?? ""}`).includes(termo)),
      unidades: (unidades ?? [])
        .map((u) => ({ id: u.id, nome: `${(u.imoveis as unknown as { nome: string } | null)?.nome ?? ""} - ${u.identificacao}` }))
        .filter((u) => normalizar(u.nome).includes(termo)),
      inquilinos: inquilinos.filter(
        (i) => normalizar(i.nome).includes(termo) || (digitos.length >= 4 && i.telefone?.includes(digitos)) || (indice && i.cpfIndice === indice),
      ),
    };
  }
  const total = resultados.imoveis.length + resultados.unidades.length + resultados.inquilinos.length;

  const grupo = "flex items-center gap-3 rounded-2xl border border-borda bg-cartao p-4 text-lg font-bold hover:border-marca";

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Busca" />
      <form role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">Buscar</label>
        <input id="q" name="q" type="search" defaultValue={busca} autoFocus placeholder="Nome, apartamento, telefone ou CPF"
          className="min-h-12 flex-1 rounded-xl border-2 border-borda bg-white px-4 text-base focus:border-marca focus:outline-none" />
        <button type="submit" className={estiloBotao("primario")}><Search aria-hidden className="size-5" /> Buscar</button>
      </form>

      {busca && total === 0 && <EstadoVazio icone={Search} titulo="Nada encontrado" texto={`Nenhum resultado para “${busca}”.`} />}

      {resultados.inquilinos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-bold">Inquilinos</h2>
          {resultados.inquilinos.map((i) => (
            <Link key={i.id} href={`/inquilinos/${i.id}`} className={grupo}>
              <UserRound aria-hidden className="size-6 text-marca" /> {i.nome}
              {i.telefone && <span className="ml-auto text-base font-normal text-suave">{formatarTelefone(i.telefone)}</span>}
            </Link>
          ))}
        </section>
      )}
      {resultados.unidades.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-bold">Apartamentos e unidades</h2>
          {resultados.unidades.map((u) => (
            <Link key={u.id} href={`/unidades/${u.id}`} className={grupo}>
              <DoorOpen aria-hidden className="size-6 text-marca" /> {u.nome}
            </Link>
          ))}
        </section>
      )}
      {resultados.imoveis.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-bold">Imóveis</h2>
          {resultados.imoveis.map((i) => (
            <Link key={i.id} href={`/imoveis/${i.id}`} className={grupo}>
              <Building2 aria-hidden className="size-6 text-marca" /> {i.nome}
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
