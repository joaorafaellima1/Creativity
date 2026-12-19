"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminCookie, checkPassword, isAdmin, sessionToken } from "@/lib/store/admin";
import { saleFromCost } from "@/lib/store/catalog";
import { getIngramConfig, getIngramQuote } from "@/lib/store/ingram";
import { prettyBrand, prettyName } from "@/lib/store/text.mjs";
import { addProposal, type QuoteStatus, updateQuote } from "@/lib/store/storage";

let failures: number[] = [];

export async function login(_state: { error?: string } | undefined, data: FormData) {
  const now = Date.now();
  failures = failures.filter((time) => now - time < 900_000);
  if (failures.length >= 10) return { error: "Muitas tentativas. Aguarde 15 minutos." };
  if (!checkPassword(String(data.get("password") ?? ""))) {
    failures.push(now);
    return { error: "Senha incorreta." };
  }
  (await cookies()).set(adminCookie, sessionToken()!, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  redirect("/loja/admin");
}

export async function logout() {
  (await cookies()).delete(adminCookie);
  redirect("/loja/admin");
}

const statuses: QuoteStatus[] = ["novo", "em_andamento", "fechado", "perdido"];

export async function saveQuote(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const id = String(data.get("id") ?? "");
  const status = String(data.get("status") ?? "") as QuoteStatus;
  await updateQuote(id, { ...(statuses.includes(status) ? { status } : {}), internalNote: String(data.get("internalNote") ?? "").slice(0, 2000) });
  revalidatePath("/loja/admin");
  redirect(`/loja/admin/orcamentos/${id}`);
}

/** Gera uma proposta pública a partir de uma cotação da Ingram: preço especial + margem da categoria. */
export async function createProposal(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const config = getIngramConfig();
  const number = String(data.get("quoteNumber") ?? "").trim();
  if (!config || !number) redirect("/loja/admin/cotacoes");
  const quote = await getIngramQuote(config, number);
  const lines = (quote.products ?? []).flatMap((product) => {
    const cost = product.price?.quotePrice;
    if (!product.ingramPartNumber || typeof cost !== "number" || cost <= 0) return [];
    const price = saleFromCost(cost, `${product.vpnCategory ?? ""} ${product.description ?? ""}`);
    if (price === null) return [];
    return [{
      sku: product.ingramPartNumber,
      vendorPartNumber: product.vendorPartNumber,
      name: prettyName(product.description || product.vendorPartNumber || product.ingramPartNumber),
      brand: product.vendorName ? prettyBrand(product.vendorName) : undefined,
      quantity: Math.max(1, Number(product.quantity) || 1),
      cost,
      price,
    }];
  });
  const proposal = await addProposal({
    ingramQuoteNumber: number,
    title: String(data.get("title") ?? "").trim().slice(0, 120) || quote.quoteName || `Proposta ${number}`,
    customerName: String(data.get("customerName") ?? "").trim().slice(0, 120) || quote.endUserInfo?.companyName,
    validUntil: (quote.ingramQuoteExpiryDate || quote.specialBidExpirationDate || "").slice(0, 10) || undefined,
    lines,
  });
  revalidatePath("/loja/admin/cotacoes");
  redirect(`/loja/admin/cotacoes/${encodeURIComponent(number)}?proposta=${proposal.id}`);
}
