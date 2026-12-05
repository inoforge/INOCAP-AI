// @vitest-environment node
import { describe, it, expect, beforeAll } from "vitest";
import { checkPassword, createSession, verifySession, SESSION_SECONDS } from "@/lib/auth";
import { allow } from "@/lib/ratelimit";
beforeAll(() => { process.env.SESSION_SECRET = "s".repeat(40); process.env.ADMIN_PASSWORD = "correct-horse"; });
describe("admin session", () => {
  it("accepts a fresh token", async () => expect(await verifySession(await createSession())).toBe(true));
  it("rejects tampered, expired, empty tokens", async () => {
    const t = await createSession(); const [exp, sig] = t.split(".");
    expect(await verifySession(`${Number(exp) + 999}.${sig}`)).toBe(false);
    expect(await verifySession(t, Date.now() + (SESSION_SECONDS + 5) * 1000)).toBe(false);
    expect(await verifySession("")).toBe(false); expect(await verifySession(undefined)).toBe(false);
  });
  it("checks the password", async () => { expect(await checkPassword("correct-horse")).toBe(true); expect(await checkPassword("wrong")).toBe(false); });
  it("fails closed when secrets are missing", async () => { const s = process.env.SESSION_SECRET; delete process.env.SESSION_SECRET; expect(await checkPassword("correct-horse")).toBe(false); process.env.SESSION_SECRET = s; });
});
describe("rate limit", () => { it("blocks after the limit and resets", () => { const n = 1000; expect([1,2,3].map(i => allow("k", 2, 100, n))).toEqual([true, true, false]); expect(allow("k", 2, 100, n + 101)).toBe(true); }); });
