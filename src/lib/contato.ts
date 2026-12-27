import { somenteDigitos } from "./formatar";

/** Número no formato internacional do Brasil (55 + DDD + número). */
export function telefoneInternacional(telefone: string): string {
  const d = somenteDigitos(telefone);
  return d.length <= 11 ? `55${d}` : d;
}

/** Link que abre o WhatsApp com a mensagem já escrita. */
export function linkWhatsapp(telefone: string, mensagem?: string): string {
  const base = `https://wa.me/${telefoneInternacional(telefone)}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}

export function linkTelefone(telefone: string): string {
  return `tel:+${telefoneInternacional(telefone)}`;
}
