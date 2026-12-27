import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideIcon } from "lucide-react";

/*
 * Componentes visuais básicos. Regras de acessibilidade aplicadas em todos:
 * área de toque mínima de 48px, texto sempre junto do ícone, contraste alto.
 */

export function juntar(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

type Variante = "primario" | "secundario" | "perigo" | "sucesso" | "discreto";

const ESTILO_BOTAO: Record<Variante, string> = {
  primario: "bg-marca text-white hover:bg-marca-escura",
  secundario: "bg-cartao text-texto border-2 border-borda hover:border-marca hover:text-marca",
  perigo: "bg-red-700 text-white hover:bg-red-800",
  sucesso: "bg-green-700 text-white hover:bg-green-800",
  discreto: "text-marca hover:bg-marca-clara",
};

export function estiloBotao(variante: Variante = "primario", extra?: string) {
  return juntar(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2.5",
    "text-base font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    ESTILO_BOTAO[variante],
    extra,
  );
}

export function Botao({
  variante = "primario",
  className,
  ...props
}: ComponentProps<"button"> & { variante?: Variante }) {
  return <button type="button" className={estiloBotao(variante, className)} {...props} />;
}

export function LinkBotao({
  variante = "primario",
  className,
  ...props
}: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link className={estiloBotao(variante, className)} {...props} />;
}

export function Cartao({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={juntar("rounded-2xl border border-borda bg-cartao p-5 shadow-sm", className)}
      {...props}
    />
  );
}

export function CabecalhoPagina({
  titulo,
  descricao,
  voltar,
  acao,
}: {
  titulo: ReactNode;
  descricao?: ReactNode;
  voltar?: { href: string; texto: string };
  acao?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-3">
      {voltar && (
        <Link
          href={voltar.href}
          className="inline-flex w-fit items-center gap-1 rounded-lg py-1 text-base font-bold text-marca hover:underline"
        >
          ← {voltar.texto}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{titulo}</h1>
          {descricao && <p className="mt-1 text-lg text-suave">{descricao}</p>}
        </div>
        {acao}
      </div>
    </header>
  );
}

type TipoAlerta = "info" | "sucesso" | "atencao" | "erro";

const ALERTA: Record<TipoAlerta, { icone: LucideIcon; estilo: string }> = {
  info: { icone: Info, estilo: "border-blue-300 bg-blue-50 text-blue-950" },
  sucesso: { icone: CheckCircle2, estilo: "border-green-300 bg-green-50 text-green-950" },
  atencao: { icone: AlertTriangle, estilo: "border-amber-300 bg-amber-50 text-amber-950" },
  erro: { icone: XCircle, estilo: "border-red-300 bg-red-50 text-red-950" },
};

export function Alerta({
  tipo = "info",
  titulo,
  children,
  className,
}: {
  tipo?: TipoAlerta;
  titulo?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const { icone: Icone, estilo } = ALERTA[tipo];
  return (
    <div
      role={tipo === "erro" ? "alert" : "status"}
      className={juntar("flex gap-3 rounded-xl border-2 p-4", estilo, className)}
    >
      <Icone aria-hidden className="mt-0.5 size-6 shrink-0" />
      <div className="min-w-0">
        {titulo && <p className="font-bold">{titulo}</p>}
        {children && <div className="text-base">{children}</div>}
      </div>
    </div>
  );
}

export function EstadoVazio({
  icone: Icone,
  titulo,
  texto,
  acao,
}: {
  icone: LucideIcon;
  titulo: string;
  texto?: string;
  acao?: ReactNode;
}) {
  return (
    <Cartao className="flex flex-col items-center gap-3 py-10 text-center">
      <Icone aria-hidden className="size-12 text-marca" />
      <p className="text-xl font-bold">{titulo}</p>
      {texto && <p className="max-w-md text-suave">{texto}</p>}
      {acao}
    </Cartao>
  );
}

const ESTILO_CAMPO =
  "w-full min-h-12 rounded-xl border-2 border-borda bg-white px-4 py-2.5 text-base text-texto " +
  "placeholder:text-gray-400 focus:border-marca focus:outline-none aria-[invalid=true]:border-red-600";

export function Campo({
  rotulo,
  dica,
  erro,
  className,
  id,
  name,
  ...props
}: ComponentProps<"input"> & { rotulo: string; dica?: string; erro?: string }) {
  const idCampo = id ?? `campo-${name}`;
  return (
    <div className={juntar("flex flex-col gap-1.5", className)}>
      <label htmlFor={idCampo} className="text-base font-bold">
        {rotulo}
        {props.required && <span className="text-red-700"> *</span>}
      </label>
      <input
        id={idCampo}
        name={name}
        className={ESTILO_CAMPO}
        aria-invalid={erro ? true : undefined}
        aria-describedby={dica || erro ? `${idCampo}-ajuda` : undefined}
        {...props}
      />
      {(erro || dica) && (
        <p id={`${idCampo}-ajuda`} className={erro ? "font-bold text-red-700" : "text-sm text-suave"}>
          {erro ?? dica}
        </p>
      )}
    </div>
  );
}

export function CampoSelecao({
  rotulo,
  dica,
  className,
  id,
  name,
  children,
  ...props
}: ComponentProps<"select"> & { rotulo: string; dica?: string }) {
  const idCampo = id ?? `campo-${name}`;
  return (
    <div className={juntar("flex flex-col gap-1.5", className)}>
      <label htmlFor={idCampo} className="text-base font-bold">
        {rotulo}
        {props.required && <span className="text-red-700"> *</span>}
      </label>
      <select id={idCampo} name={name} className={ESTILO_CAMPO} {...props}>
        {children}
      </select>
      {dica && <p className="text-sm text-suave">{dica}</p>}
    </div>
  );
}

export function CampoTexto({
  rotulo,
  dica,
  className,
  id,
  name,
  ...props
}: ComponentProps<"textarea"> & { rotulo: string; dica?: string }) {
  const idCampo = id ?? `campo-${name}`;
  return (
    <div className={juntar("flex flex-col gap-1.5", className)}>
      <label htmlFor={idCampo} className="text-base font-bold">
        {rotulo}
      </label>
      <textarea id={idCampo} name={name} rows={3} className={ESTILO_CAMPO} {...props} />
      {dica && <p className="text-sm text-suave">{dica}</p>}
    </div>
  );
}

export function Interruptor({
  rotulo,
  dica,
  name,
  defaultChecked,
}: {
  rotulo: string;
  dica?: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-borda bg-white p-4 has-[:checked]:border-marca has-[:checked]:bg-marca-clara">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-1 size-6 shrink-0 accent-[var(--marca)]"
      />
      <span>
        <span className="block font-bold">{rotulo}</span>
        {dica && <span className="block text-sm text-suave">{dica}</span>}
      </span>
    </label>
  );
}

/** Campo de dinheiro: aceita "1.500,00" ou "1500" e mostra o "R$" fixo. */
export function CampoMoeda({
  rotulo,
  dica,
  className,
  name,
  defaultValue,
  required,
  id,
}: {
  rotulo: string;
  dica?: string;
  className?: string;
  name: string;
  defaultValue?: number | null;
  required?: boolean;
  id?: string;
}) {
  const idCampo = id ?? `campo-${name}`;
  const valorInicial =
    defaultValue == null
      ? undefined
      : defaultValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <div className={juntar("flex flex-col gap-1.5", className)}>
      <label htmlFor={idCampo} className="text-base font-bold">
        {rotulo}
        {required && <span className="text-red-700"> *</span>}
      </label>
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-4 flex items-center font-bold text-suave">
          R$
        </span>
        <input
          id={idCampo}
          name={name}
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={valorInicial}
          required={required}
          autoComplete="off"
          className={juntar(ESTILO_CAMPO, "pl-12")}
        />
      </div>
      {dica && <p className="text-sm text-suave">{dica}</p>}
    </div>
  );
}
