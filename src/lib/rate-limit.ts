/** Limite simples por IP, em memória: no máximo `max` pedidos a cada `windowMs`. */
export function createIpLimiter(max: number, windowMs: number) {
  const recent = new Map<string, number[]>();
  return (request: Request) => {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const now = Date.now();
    const hits = (recent.get(ip) ?? []).filter((time) => now - time < windowMs);
    if (hits.length >= max) return false;
    recent.set(ip, [...hits, now]);
    if (recent.size > 5000) recent.clear();
    return true;
  };
}
