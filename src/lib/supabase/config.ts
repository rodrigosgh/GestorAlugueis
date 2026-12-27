/**
 * URL do projeto e chave publicável do Supabase.
 *
 * As duas são públicas por definição (vão para o navegador). A segurança dos
 * dados vem do login e das regras de Row Level Security do banco.
 * Variáveis de ambiente podem sobrescrever os valores padrão.
 * NUNCA coloque aqui a chave secreta (secret key / service_role).
 */
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://hvovplavtlywlzleysgf.supabase.co";

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_UBhHK1M0-jTQQqufx1yjGw_GrxHzRqK";
