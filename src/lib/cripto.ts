import "server-only";
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

/*
 * Criptografia de dados pessoais sensíveis (CPF e RG) antes de irem ao
 * banco. Mesmo que alguém tenha acesso ao banco, não lê os documentos.
 *
 * - AES-256-GCM (confidencialidade + integridade), IV aleatório por valor.
 * - HMAC-SHA256 para o "índice" do CPF: permite achar duplicidades e
 *   buscar por CPF sem guardar o número.
 * - As duas chaves são derivadas (HKDF) da variável CHAVE_CRIPTOGRAFIA,
 *   que fica só no servidor (Vercel), nunca no código nem no navegador.
 */

const VERSAO = "v1";

function chaveMestra(): Buffer {
  const base64 = process.env.CHAVE_CRIPTOGRAFIA;
  const chave = base64 ? Buffer.from(base64, "base64") : null;
  if (!chave || chave.length !== 32) {
    throw new Error("CHAVE_CRIPTOGRAFIA ausente ou inválida (32 bytes em base64).");
  }
  return chave;
}

function derivar(finalidade: string): Buffer {
  return Buffer.from(hkdfSync("sha256", chaveMestra(), Buffer.alloc(0), finalidade, 32));
}

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const cifra = createCipheriv("aes-256-gcm", derivar("gestor-alugueis/cifra"), iv);
  const conteudo = Buffer.concat([cifra.update(texto, "utf8"), cifra.final()]);
  const tag = cifra.getAuthTag();
  return `${VERSAO}:${Buffer.concat([iv, tag, conteudo]).toString("base64")}`;
}

export function decifrar(valor: string): string {
  const [versao, base64] = valor.split(":");
  if (versao !== VERSAO || !base64) throw new Error("Formato de dado cifrado desconhecido.");
  const dados = Buffer.from(base64, "base64");
  const decifra = createDecipheriv("aes-256-gcm", derivar("gestor-alugueis/cifra"), dados.subarray(0, 12));
  decifra.setAuthTag(dados.subarray(12, 28));
  return Buffer.concat([decifra.update(dados.subarray(28)), decifra.final()]).toString("utf8");
}

/** Decifra sem derrubar a página se o dado estiver corrompido. */
export function decifrarSeguro(valor: string | null): string | null {
  if (!valor) return null;
  try {
    return decifrar(valor);
  } catch {
    return null;
  }
}

/** Índice determinístico do CPF (somente dígitos) para busca e unicidade. */
export function indiceCpf(cpfDigitos: string): string {
  return createHmac("sha256", derivar("gestor-alugueis/indice-cpf")).update(cpfDigitos).digest("hex");
}
