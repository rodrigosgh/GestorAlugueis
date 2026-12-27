import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Search, Settings, Users, Wallet } from "lucide-react";
import { CartoesResumo } from "@/components/CartoesResumo";
import { ListaAvisos } from "@/components/ListaAvisos";
import { Cartao, LinkBotao, estiloBotao } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterConfiguracao } from "@/lib/dados/configuracoes";
import { listarImoveis } from "@/lib/dados/imoveis";
import { gerarCobrancas, pagamentosDoMes } from "@/lib/dados/pagamentos";
import { carregarPainel } from "@/lib/dados/painel";
import { hoje, inicioDoMes } from "@/lib/datas";
import { nomeDoMes } from "@/lib/formatar";
import { resumir } from "@/lib/linhas";

export const metadata: Metadata = { title: "Início" };

function dataPorExtenso(data: string) {
  const [a, m, d] = data.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(a, m - 1, d)));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default async function Painel() {
  const usuario = await exigirUsuario();
  const dataHoje = hoje();
  const mes = inicioDoMes(dataHoje);

  await gerarCobrancas();
  const config = await obterConfiguracao(usuario.id);
  const [imoveis, painel, mesAtual] = await Promise.all([
    listarImoveis(usuario.id),
    carregarPainel(usuario.id, config),
    pagamentosDoMes(usuario.id, mes, config, { incluirAtrasadosAnteriores: true }),
  ]);
  const resumo = resumir(mesAtual.doMes, mesAtual.anteriores, dataHoje);
  const primeiroNome = usuario.nome.split(" ")[0];

  if (imoveis.length === 0) {
    return (
      <div className="flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold">Bem-vindo, {primeiroNome}!</h1>
          <p className="text-lg text-suave">Vamos começar em 3 passos simples:</p>
        </div>
        <ol className="flex flex-col gap-3">
          {[
            { icone: Building2, titulo: "Cadastre um imóvel", texto: "O prédio, condomínio ou casa." },
            { icone: Building2, titulo: "Adicione os apartamentos", texto: "Dá para cadastrar vários de uma vez." },
            { icone: Users, titulo: "Alugue para os inquilinos", texto: "Os pagamentos de cada mês aparecem sozinhos." },
          ].map(({ icone: Icone, titulo, texto }, i) => (
            <li key={titulo} className="flex items-center gap-4 rounded-2xl border border-borda bg-cartao p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-marca text-xl font-bold text-white">{i + 1}</span>
              <span><span className="block text-lg font-bold">{titulo}</span><span className="text-suave">{texto}</span></span>
              <Icone aria-hidden className="ml-auto hidden size-7 text-marca sm:block" />
            </li>
          ))}
        </ol>
        <LinkBotao href="/imoveis/novo" className="w-fit text-lg">Começar: cadastrar imóvel</LinkBotao>
      </div>
    );
  }

  const totalUnidades = imoveis.reduce((s, i) => s + i.totalUnidades, 0);
  const ocupadas = imoveis.reduce((s, i) => s + i.ocupadas, 0);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <div>
          <p className="text-lg text-suave">{dataPorExtenso(dataHoje)}</p>
          <h1 className="text-3xl font-bold">Olá, {primeiroNome}!</h1>
        </div>
        <form action="/busca" role="search" className="flex gap-2">
          <label htmlFor="busca-geral" className="sr-only">Buscar</label>
          <input id="busca-geral" name="q" type="search" placeholder="Buscar inquilino, apartamento ou imóvel"
            className="min-h-12 flex-1 rounded-xl border-2 border-borda bg-white px-4 text-base focus:border-marca focus:outline-none" />
          <button type="submit" className={estiloBotao("primario")}>
            <Search aria-hidden className="size-5" /> <span className="hidden sm:inline">Buscar</span>
          </button>
        </form>
      </header>

      <section aria-labelledby="titulo-avisos" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="titulo-avisos" className="text-2xl font-bold">
            {painel.avisos.length ? `Avisos (${painel.avisos.length})` : "Avisos"}
          </h2>
          <Link href="/configuracoes#avisos" className="flex items-center gap-1 font-bold text-marca">
            <Settings aria-hidden className="size-5" /> Escolher avisos
          </Link>
        </div>
        <ListaAvisos avisos={painel.avisos} />
      </section>

      <section aria-labelledby="titulo-mes" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="titulo-mes" className="text-2xl font-bold">{nomeDoMes(mes)} em números</h2>
          <LinkBotao href="/pagamentos" variante="secundario">
            <Wallet aria-hidden className="size-5" /> Ver pagamentos
          </LinkBotao>
        </div>
        <CartoesResumo resumo={resumo} />
      </section>

      <section aria-label="Ocupação" className="grid gap-3 sm:grid-cols-3">
        <Cartao><p className="text-suave">Imóveis</p><p className="text-3xl font-bold">{imoveis.length}</p></Cartao>
        <Cartao><p className="text-suave">Alugados</p><p className="text-3xl font-bold text-green-800">{ocupadas} de {totalUnidades}</p></Cartao>
        <Cartao><p className="text-suave">Vagos</p><p className="text-3xl font-bold">{totalUnidades - ocupadas}</p></Cartao>
      </section>
    </div>
  );
}
