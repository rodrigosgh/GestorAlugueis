import "server-only";
import { cache } from "react";
import { criarClienteServidor } from "../supabase/servidor";
import type { Database } from "../supabase/tipos-banco";

export type Configuracao = Database["public"]["Tables"]["configuracoes"]["Row"];

/** Configurações do dono (multa, juros, avisos, mensagem de cobrança). */
export const obterConfiguracao = cache(async (donoId: string): Promise<Configuracao> => {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("configuracoes").select("*").eq("dono_id", donoId).single();
  if (error || !data) throw new Error("Não foi possível carregar as configurações.");
  return {
    ...data,
    multa_percentual: Number(data.multa_percentual),
    juros_mensal_percentual: Number(data.juros_mensal_percentual),
  };
});
