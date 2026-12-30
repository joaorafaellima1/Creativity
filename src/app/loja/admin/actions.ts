"use server";

import Anthropic from "@anthropic-ai/sdk";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { adminCookie, checkPassword, isAdmin, sessionToken } from "@/lib/store/admin";
import { saleFromCost } from "@/lib/store/catalog";
import { getIngramConfig, getIngramQuote } from "@/lib/store/ingram";
import { productBrand, prettyName } from "@/lib/store/text.mjs";
import { getCloudConfig } from "@/lib/store/cloud";
import { customerPayload, orderPayload } from "@/lib/store/cloud-order.mjs";
import { cloudErrorText, cloudOrderDraft, cloudOrdersEnabled, createCloudCustomer, createCloudOrder, estimateCloudOrder, findCloudCustomer, getCloudOrder } from "@/lib/store/cloud-orders";
import { addProposal, type ContactStatus, contactStatusLabel, deleteConversation, getConversation, getQuote, type QuoteStatus, saveTrialResult, saveUploadedImage, setManualImage, startTrial, updateCloudOrder, updateContactStatus, updateConversation, updateQuote } from "@/lib/store/storage";
import { sendText, whatsappConfig } from "@/lib/whatsapp/cloud-api";
import { isPending, lastClient, respond, windowOpen } from "@/lib/whatsapp/engine";
import { runTrial, scenarios } from "@/lib/whatsapp/sales-trial";
import { sellerReply } from "@/lib/whatsapp/seller";
import { engineDeps } from "@/lib/whatsapp/service";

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

export async function saveContactStatus(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const status = String(data.get("status") ?? "");
  if (Object.hasOwn(contactStatusLabel, status)) await updateContactStatus(String(data.get("id") ?? ""), status as ContactStatus);
  // "layout" atualiza também a quantidade de novos no menu.
  revalidatePath("/loja/admin", "layout");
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
      brand: product.vendorName ? productBrand(product.vendorName) : undefined,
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

/** Tipo real da imagem pelos primeiros bytes; não confia na extensão enviada. */
function imageType(bytes: Buffer): "jpg" | "png" | "webp" | undefined {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return undefined;
}

export async function saveProductImage(_state: { message?: string; error?: string } | undefined, data: FormData) {
  if (!(await isAdmin())) return { error: "Sessão expirada. Entre de novo." };
  const sku = String(data.get("sku") ?? "").trim().slice(0, 40);
  if (!sku) return { error: "Produto inválido." };
  if (data.get("remove") === "1") {
    await setManualImage(sku, null);
    revalidatePath("/loja/admin/fotos");
    return { message: "Foto removida. Volta a valer a do Icecat, se houver." };
  }
  const file = data.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > 3 * 1024 * 1024) return { error: "A foto passa de 3 MB. Reduza e tente de novo." };
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = imageType(bytes);
    if (!type) return { error: "Use uma foto JPG, PNG ou WebP." };
    await saveUploadedImage(sku, bytes, type);
    revalidatePath("/loja/admin/fotos");
    return { message: "Foto salva." };
  }
  const link = String(data.get("url") ?? "").trim();
  if (link) {
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      return { error: "Link inválido." };
    }
    if (url.protocol !== "https:") return { error: "O link precisa começar com https://" };
    await setManualImage(sku, { src: url.toString(), kind: "link" });
    revalidatePath("/loja/admin/fotos");
    return { message: "Link salvo." };
  }
  return { error: "Escolha um arquivo ou cole um link." };
}

/** Confere o pedido de nuvem na Ingram: procura o cliente pelo CNPJ e, se ele existir, pede a estimativa. Não cria nada. */
export async function checkCloudOrder(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const id = String(data.get("id") ?? "");
  const quote = await getQuote(id);
  const config = getCloudConfig();
  if (!quote || !config) redirect(`/loja/admin/orcamentos/${id}`);
  try {
    const customer = await findCloudCustomer(config, quote.customer.cnpj);
    const draft = await cloudOrderDraft(quote);
    let estimate: { total: number; currency: string; at: string } | undefined;
    if (customer?.id && draft.configured && !draft.missing.length) {
      estimate = { ...(await estimateCloudOrder(config, orderPayload(quote, draft.lines, customer.id))), at: new Date().toISOString() };
    }
    await updateCloudOrder(id, { customerId: customer?.id, customerStatus: customer?.status, estimate, checkedAt: new Date().toISOString(), lastError: undefined },
      customer?.id ? `Cliente encontrado na Ingram (${customer.id}, ${customer.status ?? "sem status"}).${estimate ? ` Estimativa: ${estimate.currency} ${estimate.total}.` : ""}` : "Cliente ainda não existe na Ingram. Ele será criado no envio.");
  } catch (error) {
    await updateCloudOrder(id, { lastError: cloudErrorText(error), checkedAt: new Date().toISOString() }, `Erro ao conferir: ${cloudErrorText(error)}`);
  }
  redirect(`/loja/admin/orcamentos/${id}`);
}

/** Envia o pedido de nuvem para a Ingram: cria o cliente, se faltar, e o pedido. Só com STORE_CLOUD_ORDERS=on. */
export async function sendCloudOrder(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const id = String(data.get("id") ?? "");
  const quote = await getQuote(id);
  const config = getCloudConfig();
  if (!quote || !config) redirect(`/loja/admin/orcamentos/${id}`);
  if (data.get("confirm") !== "sim" || !cloudOrdersEnabled() || quote.cloudOrder?.orderId) redirect(`/loja/admin/orcamentos/${id}`);
  try {
    const draft = await cloudOrderDraft(quote);
    if (!draft.configured || draft.missing.length) throw new Error(draft.configured ? draft.missing.join(" ") : "Ingram Cloud não configurada");
    let customerId = quote.cloudOrder?.customerId ?? (await findCloudCustomer(config, quote.customer.cnpj))?.id;
    if (!customerId) {
      const created = await createCloudCustomer(config, customerPayload(quote));
      if (!created.id) throw new Error("A Ingram não devolveu o código do cliente");
      customerId = created.id;
      await updateCloudOrder(id, { customerId, customerStatus: created.status }, `Cliente criado na Ingram (${created.id}, ${created.status ?? "sem status"}).`);
    }
    const order = await createCloudOrder(config, orderPayload(quote, draft.lines, customerId));
    await updateCloudOrder(id, { customerId, orderId: order.id, orderStatus: order.status, sentAt: new Date().toISOString(), lastError: undefined }, `Pedido enviado à Ingram: ${order.id ?? "sem número"} (${order.status ?? "sem status"}).`);
    await updateQuote(id, { status: "em_andamento" });
  } catch (error) {
    await updateCloudOrder(id, { lastError: cloudErrorText(error) }, `Erro no envio: ${cloudErrorText(error)}`);
  }
  redirect(`/loja/admin/orcamentos/${id}`);
}

/** Atualiza a situação do pedido de nuvem na Ingram. Só leitura. */
export async function refreshCloudOrder(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const id = String(data.get("id") ?? "");
  const quote = await getQuote(id);
  const config = getCloudConfig();
  if (!quote?.cloudOrder?.orderId || !config) redirect(`/loja/admin/orcamentos/${id}`);
  try {
    const order = await getCloudOrder(config, quote.cloudOrder.orderId);
    const changed = order.status !== quote.cloudOrder.orderStatus;
    await updateCloudOrder(id, { orderStatus: order.status, checkedAt: new Date().toISOString(), lastError: undefined }, changed ? `Situação na Ingram: ${order.status}.` : undefined);
  } catch (error) {
    await updateCloudOrder(id, { lastError: cloudErrorText(error) }, `Erro ao consultar: ${cloudErrorText(error)}`);
  }
  redirect(`/loja/admin/orcamentos/${id}`);
}

/** Assume a conversa do WhatsApp ou devolve para a assistente. */
export async function setChatMode(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const id = String(data.get("id") ?? "");
  const mode = data.get("mode") === "ia" ? ("ia" as const) : ("pessoa" as const);
  // Ao devolver, a assistente espera a próxima mensagem do cliente em vez de responder às antigas.
  await updateConversation(id, (chat) => ({ mode, attention: undefined, ...(mode === "ia" ? { answeredId: lastClient(chat)?.id } : {}) }));
  revalidatePath("/loja/admin", "layout");
}

/** Marca a conversa como teste da equipe, ou desfaz. */
export async function setChatTest(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  await updateConversation(String(data.get("id") ?? ""), () => ({ test: data.get("test") === "sim" || undefined }));
  revalidatePath("/loja/admin", "layout");
}

/** Responde de novo à última mensagem do cliente quando a resposta anterior não saiu. */
export async function retryChat(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const id = String(data.get("id") ?? "");
  const deps = engineDeps();
  if (deps) {
    // Só o envio que falhou deixa o erro gravado sem resposta depois da mensagem do cliente.
    await updateConversation(id, (chat) => (chat.lastError && chat.messages.at(-1)?.from === "cliente" ? { answeredId: undefined, attention: undefined, lastError: undefined } : {}));
    const chat = await getConversation(id);
    if (chat && isPending(chat)) await respond(id, { ...deps, waitMs: 0 });
  }
  revalidatePath("/loja/admin", "layout");
}

export async function sendChatReply(_state: { error?: string; text?: string; sentAt?: string } | undefined, data: FormData): Promise<{ error?: string; text?: string; sentAt?: string }> {
  if (!(await isAdmin())) return { error: "Sessão expirada. Entre de novo." };
  const id = String(data.get("id") ?? "");
  const text = String(data.get("text") ?? "").trim().slice(0, 4000);
  const config = whatsappConfig();
  const chat = await getConversation(id);
  if (!config || !chat || !text) return { error: "Escreva uma mensagem.", text };
  if (!windowOpen(chat)) return { error: "Passaram 24 horas desde a última mensagem do cliente.", text };
  // Pausa a assistente antes do envio, para as duas respostas não se cruzarem.
  await updateConversation(id, () => ({ mode: "pessoa" }));
  let sentId: string;
  try {
    sentId = await sendText(config, chat, text);
  } catch (error) {
    console.error("[whatsapp] resposta do painel:", error instanceof Error ? error.message : "erro");
    return { error: "O WhatsApp não aceitou a mensagem. Tente de novo.", text };
  }
  const at = new Date().toISOString();
  await updateConversation(id, (current) => ({ messages: [...current.messages, { id: sentId, at, from: "pessoa" as const, text }], answeredId: lastClient(current)?.id, attention: undefined, updatedAt: at }));
  revalidatePath("/loja/admin", "layout");
  return { sentAt: at };
}

export async function removeChat(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  if (data.get("confirm") === "sim") await deleteConversation(String(data.get("id") ?? ""));
  revalidatePath("/loja/admin", "layout");
  redirect("/loja/admin/whatsapp");
}

/** Roda a prova de vendas com a IA real. Usa crédito da Anthropic, mas não fala com cliente nenhum. */
export async function startSalesTrial(data: FormData) {
  if (!(await isAdmin())) redirect("/loja/admin");
  const chosen = String(data.get("scenario") ?? "");
  const names = scenarios.map(({ name }) => name).filter((name) => !chosen || name === chosen);
  if (process.env.ANTHROPIC_API_KEY?.trim() && (await startTrial(names))) {
    after(async () => {
      const client = new Anthropic({ timeout: 90_000 });
      await runTrial(names, client, (chat, actions) => sellerReply(chat, actions, { client, model: process.env.WHATSAPP_MODEL?.trim() }), saveTrialResult);
    });
  }
  redirect("/loja/admin/whatsapp/prova");
}
