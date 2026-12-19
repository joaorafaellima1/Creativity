import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const adminCookie = "loja_admin";

function password() {
  const value = process.env.STORE_ADMIN_PASSWORD?.trim();
  return value && value.length >= 10 ? value : undefined;
}

export const adminConfigured = () => Boolean(password());

/** Valor do cookie de sessão: assinatura derivada da senha. Trocar a senha encerra todas as sessões. */
export function sessionToken() {
  const secret = password();
  return secret ? createHmac("sha256", secret).update("loja-admin-v1").digest("base64url") : undefined;
}

const same = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

export function checkPassword(attempt: string) {
  const secret = password();
  return Boolean(secret && same(attempt, secret));
}

export async function isAdmin() {
  const expected = sessionToken();
  const value = (await cookies()).get(adminCookie)?.value;
  return Boolean(expected && value && same(value, expected));
}
