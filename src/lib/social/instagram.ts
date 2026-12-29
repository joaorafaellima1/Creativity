/** API oficial do Instagram (login do Instagram). Os erros trazem só o código: nada do acesso vai para os registros. */
const HOST = "https://graph.instagram.com";
const VERSION = "v27.0";

type Reply = { id?: string; user_id?: string; username?: string; status_code?: string; access_token?: string; error?: { code?: number; error_subcode?: number } };

async function read(response: Response) {
  const data = (await response.json().catch(() => ({}))) as Reply;
  if (!response.ok) throw new Error(`Instagram ${response.status} código ${data.error?.code ?? "?"}/${data.error?.error_subcode ?? "-"}`);
  return data;
}

const options = (token: string): RequestInit => ({ headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(30_000) });
const get = async (token: string, path: string) => read(await fetch(`${HOST}/${VERSION}/${path}`, options(token)));
const post = async (token: string, path: string, fields: Record<string, string>) =>
  read(await fetch(`${HOST}/${VERSION}/${path}`, { ...options(token), method: "POST", body: new URLSearchParams(fields) }));

const idOf = (data: Reply) => {
  if (!data.id) throw new Error("Instagram respondeu sem identificador");
  return data.id;
};

export type InstagramApi = ReturnType<typeof instagramApi>;

export function instagramApi(token: string) {
  return {
    async account() {
      const data = await get(token, "me?fields=user_id,username");
      return { id: String(data.user_id ?? ""), username: data.username ?? "" };
    },
    create: async (account: string, fields: Record<string, string>) => idOf(await post(token, `${account}/media`, fields)),
    status: async (creationId: string) => (await get(token, `${creationId}?fields=status_code`)).status_code ?? "",
    publish: async (account: string, creationId: string) => idOf(await post(token, `${account}/media_publish`, { creation_id: creationId })),
  };
}

/** Troca o acesso por outro com mais 60 dias. A Meta só aceita depois de 24 horas. */
export async function refreshInstagramToken(token: string) {
  const query = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: token });
  const data = await read(await fetch(`${HOST}/refresh_access_token?${query}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) }));
  if (!data.access_token) throw new Error("Instagram não devolveu o acesso renovado");
  return data.access_token;
}
