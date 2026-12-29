/** API oficial do Instagram (login unificado: usuário do sistema da empresa). Os erros trazem só o código: nada do acesso vai para os registros. */
const HOST = "https://graph.facebook.com";
const VERSION = "v27.0";

type Reply = { id?: string; username?: string; status_code?: string; error?: { code?: number; error_subcode?: number } };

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

export function instagramApi(token: string, accountId: string) {
  return {
    async account() {
      const data = await get(token, `${accountId}?fields=username`);
      return { id: accountId, username: data.username ?? "" };
    },
    create: async (account: string, fields: Record<string, string>) => idOf(await post(token, `${account}/media`, fields)),
    status: async (creationId: string) => (await get(token, `${creationId}?fields=status_code`)).status_code ?? "",
    publish: async (account: string, creationId: string) => idOf(await post(token, `${account}/media_publish`, { creation_id: creationId })),
  };
}
