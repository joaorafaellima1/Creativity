export type ContactInput = { name: string; company: string; email: string; phone?: string; interest?: string; challenge?: string };

export type ContactResult = { kind: "ok"; contact: ContactInput } | { kind: "spam" } | { kind: "invalid"; error: string };

export const isEmail = (value: string) => value.length <= 254 && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(value);

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
/** Campo de uma linha só: quebras e outros caracteres de controle viram espaço. */
const line = (value: unknown, max: number) => text(typeof value === "string" ? value.replace(/\p{Cc}+/gu, " ") : "", max);

/** Valida o formulário de contato e devolve só os campos que podem ser gravados. */
export function parseContact(input: unknown): ContactResult {
  if (!input || typeof input !== "object") return { kind: "invalid", error: "Pedido inválido" };
  const body = input as Record<string, unknown>;
  // Campo escondido: só robôs preenchem.
  if (body.website) return { kind: "spam" };
  if (body.consent !== "aceito") return { kind: "invalid", error: "Autorize o uso dos dados para receber o retorno." };
  const name = line(body.name, 100);
  const company = line(body.company, 120);
  if (!name || !company) return { kind: "invalid", error: "Informe nome e empresa." };
  const email = line(body.email, 300);
  if (!isEmail(email)) return { kind: "invalid", error: "Informe um e-mail válido." };
  return {
    kind: "ok",
    contact: {
      name,
      company,
      email,
      phone: line(body.phone, 32) || undefined,
      interest: line(body.interest, 80) || undefined,
      challenge: text(body.challenge, 600) || undefined,
    },
  };
}
