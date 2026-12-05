import { NextResponse } from "next/server";
import { z } from "zod";
import { COOKIE, SESSION_SECONDS, adminConfigured, checkPassword, createSession } from "@/lib/auth";
import { allow, clientIp } from "@/lib/ratelimit";
import { err, readJson, serverError } from "@/lib/http";
export async function POST(req: Request) {
  try {
    if (!adminConfigured()) return err(503, "Admin is not configured. Set ADMIN_PASSWORD and SESSION_SECRET (32+ chars).");
    if (!allow(`login:${clientIp(req)}`, 5, 15 * 60 * 1000)) return err(429, "Too many attempts. Try again in 15 minutes.");
    const p = z.object({ password: z.string().min(1).max(200) }).safeParse(await readJson(req));
    if (!p.success || !(await checkPassword(p.data.password))) return err(401, "Incorrect password.");
    const https = new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, await createSession(), { httpOnly: true, sameSite: "strict", secure: https, path: "/", maxAge: SESSION_SECONDS });
    return res;
  } catch (e) { return serverError(e); }
}
