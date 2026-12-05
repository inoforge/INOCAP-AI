// @vitest-environment node
import { describe, it, expect, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
type Db = typeof import("@/lib/db"); let d: Db;
const base = { name: "Asha", email: "asha@example.com", category: "career" as const, subject: "CV review", message: "Please review my CV." };
beforeAll(async () => { process.env.DATABASE_URL = "file:" + join(mkdtempSync(join(tmpdir(), "inocap-")), "t.db"); d = await import("@/lib/db"); });
describe("database", () => {
  it("creates, reads, updates and deletes", async () => {
    const s = await d.createSubmission(base); expect(s.status).toBe("new");
    expect((await d.getSubmission(s.id))?.subject).toBe("CV review");
    expect((await d.updateSubmission(s.id, { status: "resolved", subject: "Updated" }))?.status).toBe("resolved");
    expect(await d.updateSubmission("missing", { status: "new" })).toBeNull();
    expect(await d.deleteSubmission(s.id)).toBe(true); expect(await d.deleteSubmission(s.id)).toBe(false);
  });
  it("searches, filters, paginates and escapes LIKE wildcards", async () => {
    for (let i = 0; i < 12; i++) await d.createSubmission({ ...base, name: `User${i}`, category: i % 2 ? "finance" : "student", subject: `Topic ${i}`, message: i === 3 ? "100% budget plan" : "Regular message text" });
    const all = await d.listSubmissions({ category: "finance", pageSize: 5 }); expect(all.total).toBe(6); expect(all.items).toHaveLength(5);
    expect((await d.listSubmissions({ category: "finance", pageSize: 5, page: 2 })).items).toHaveLength(1);
    expect((await d.listSubmissions({ q: "User7" })).total).toBe(1);
    expect((await d.listSubmissions({ q: "100%" })).total).toBe(1);
    expect((await d.listSubmissions({ q: "%" })).total).toBe(1);
    expect((await d.listSubmissions({ status: "archived" })).total).toBe(0);
  });
  it("computes stats and stores AI responses", async () => {
    const s = await d.createSubmission(base); await d.setAiResponse(s.id, "answer"); await d.updateSubmission(s.id, { status: "in_progress" });
    const st = await d.getStats(); expect(st.total).toBeGreaterThan(12); expect(st.aiAnswered).toBe(1); expect(st.byStatus.in_progress).toBe(1); expect(st.last7Days).toBe(st.total);
  });
  it("persists settings with defaults", async () => {
    expect((await d.getSettings()).acceptingSubmissions).toBe(true);
    const n = await d.saveSettings({ siteTitle: "X", welcomeMessage: "hi", acceptingSubmissions: false, aiEnabled: false });
    expect(n).toEqual({ siteTitle: "X", welcomeMessage: "hi", acceptingSubmissions: false, aiEnabled: false });
  });
});
