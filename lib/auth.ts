// Web Crypto only, so it runs in both the Edge middleware and Node route handlers.
const enc = new TextEncoder();
export const COOKIE = "inocap_admin";
export const SESSION_SECONDS = 60 * 60 * 8;

const secret = () => { const s = process.env.SESSION_SECRET; return s && s.length >= 32 ? s : null; };
async function hmac(data: string, key: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(data));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function createSession(nowMs = Date.now()) {
  const s = secret(); if (!s) throw new Error("SESSION_SECRET must be set (32+ characters).");
  const exp = Math.floor(nowMs / 1000) + SESSION_SECONDS;
  return `${exp}.${await hmac(String(exp), s)}`;
}
export async function verifySession(token: string | undefined | null, nowMs = Date.now()) {
  const s = secret(); if (!s || !token) return false;
  const [exp, sig] = token.split("."); if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < Math.floor(nowMs / 1000)) return false;
  return safeEqual(sig, await hmac(exp, s));
}
export async function checkPassword(input: string) {
  const p = process.env.ADMIN_PASSWORD; if (!p || !secret()) return false;
  const [a, b] = await Promise.all([hmac(input, "cmp"), hmac(p, "cmp")]);
  return safeEqual(a, b);
}
export const adminConfigured = () => !!process.env.ADMIN_PASSWORD && !!secret();
