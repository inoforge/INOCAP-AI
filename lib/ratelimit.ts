const hits = new Map<string, { n: number; reset: number }>();
/** In-memory fixed-window limiter. Per server instance; use a shared store if you scale out. */
export function allow(key: string, limit: number, windowMs: number, now = Date.now()) {
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return true; }
  if (h.n >= limit) return false;
  h.n++; return true;
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
