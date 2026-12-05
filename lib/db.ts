import { createClient, type Client, type Row } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { CATEGORIES, STATUSES, type Category, type Settings, type Stats, type Status, type Submission, type SubmissionList } from "./types";

let client: Client | undefined;
let ready: Promise<void> | undefined;

function getClient() {
  if (!client) {
    const url = process.env.DATABASE_URL || "file:data/inocap.db";
    if (url.startsWith("file:")) mkdirSync(dirname(url.slice(5)), { recursive: true });
    client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  }
  return client;
}
async function init(c: Client) {
  await c.batch([
    `CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, category TEXT NOT NULL,
      subject TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
      ai_response TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_sub_status ON submissions(status)`,
    `CREATE INDEX IF NOT EXISTS idx_sub_created ON submissions(created_at)`,
    `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  ], "write");
}
export async function db() { const c = getClient(); ready ??= init(c); await ready; return c; }

const toSub = (r: Row): Submission => ({
  id: String(r.id), name: String(r.name), email: String(r.email), category: String(r.category) as Category,
  subject: String(r.subject), message: String(r.message), status: String(r.status) as Status,
  aiResponse: r.ai_response == null ? null : String(r.ai_response), createdAt: String(r.created_at), updatedAt: String(r.updated_at),
});

export interface SubInput { name: string; email: string; category: Category; subject: string; message: string; status?: Status }

export async function createSubmission(i: SubInput): Promise<Submission> {
  const c = await db(); const now = new Date().toISOString(); const id = randomUUID();
  await c.execute({ sql: `INSERT INTO submissions (id,name,email,category,subject,message,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)`,
    args: [id, i.name, i.email, i.category, i.subject, i.message, i.status ?? "new", now, now] });
  return (await getSubmission(id))!;
}
export async function getSubmission(id: string) {
  const c = await db(); const r = await c.execute({ sql: "SELECT * FROM submissions WHERE id = ?", args: [id] });
  return r.rows[0] ? toSub(r.rows[0]) : null;
}
export async function listSubmissions(o: { q?: string; status?: string; category?: string; page?: number; pageSize?: number }): Promise<SubmissionList> {
  const c = await db(); const where: string[] = []; const args: (string | number)[] = [];
  if (o.q?.trim()) {
    const like = `%${o.q.trim().replace(/[\\%_]/g, m => "\\" + m)}%`;
    where.push(`(name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR subject LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')`);
    args.push(like, like, like, like);
  }
  if (o.status && (STATUSES as readonly string[]).includes(o.status)) { where.push("status = ?"); args.push(o.status); }
  if (o.category && (CATEGORIES as readonly string[]).includes(o.category)) { where.push("category = ?"); args.push(o.category); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const pageSize = Math.min(Math.max(o.pageSize ?? 10, 1), 100); const page = Math.max(o.page ?? 1, 1);
  const total = Number((await c.execute({ sql: `SELECT COUNT(*) AS n FROM submissions ${w}`, args })).rows[0].n);
  const rows = await c.execute({ sql: `SELECT * FROM submissions ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`, args: [...args, pageSize, (page - 1) * pageSize] });
  return { items: rows.rows.map(toSub), total, page, pageSize };
}
export async function updateSubmission(id: string, patch: Partial<SubInput>) {
  const map: Record<string, string> = { name: "name", email: "email", category: "category", subject: "subject", message: "message", status: "status" };
  const sets: string[] = []; const args: (string | number)[] = [];
  for (const [k, col] of Object.entries(map)) { const v = (patch as Record<string, string | undefined>)[k]; if (v !== undefined) { sets.push(`${col} = ?`); args.push(v); } }
  if (!sets.length) return getSubmission(id);
  sets.push("updated_at = ?"); args.push(new Date().toISOString());
  const c = await db(); const r = await c.execute({ sql: `UPDATE submissions SET ${sets.join(", ")} WHERE id = ?`, args: [...args, id] });
  return r.rowsAffected ? getSubmission(id) : null;
}
export async function setAiResponse(id: string, text: string) {
  const c = await db(); await c.execute({ sql: "UPDATE submissions SET ai_response = ?, updated_at = ? WHERE id = ?", args: [text, new Date().toISOString(), id] });
}
export async function deleteSubmission(id: string) {
  const c = await db(); return (await c.execute({ sql: "DELETE FROM submissions WHERE id = ?", args: [id] })).rowsAffected > 0;
}
export async function getStats(): Promise<Stats> {
  const c = await db();
  const byStatus = Object.fromEntries(STATUSES.map(s => [s, 0])) as Record<Status, number>;
  const byCategory = Object.fromEntries(CATEGORIES.map(s => [s, 0])) as Record<Category, number>;
  for (const r of (await c.execute("SELECT status, COUNT(*) n FROM submissions GROUP BY status")).rows) byStatus[String(r.status) as Status] = Number(r.n);
  for (const r of (await c.execute("SELECT category, COUNT(*) n FROM submissions GROUP BY category")).rows) byCategory[String(r.category) as Category] = Number(r.n);
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const last7Days = Number((await c.execute({ sql: "SELECT COUNT(*) n FROM submissions WHERE created_at >= ?", args: [since] })).rows[0].n);
  const aiAnswered = Number((await c.execute("SELECT COUNT(*) n FROM submissions WHERE ai_response IS NOT NULL")).rows[0].n);
  return { total: Object.values(byStatus).reduce((a, b) => a + b, 0), last7Days, aiAnswered, byStatus, byCategory };
}

export const DEFAULT_SETTINGS: Settings = {
  siteTitle: "INOCAP AI", welcomeMessage: "Tell us what you need help with. Our assistant and team will take it from there.",
  acceptingSubmissions: true, aiEnabled: true,
};
export async function getSettings(): Promise<Settings> {
  const c = await db(); const out: Record<string, string> = {};
  for (const r of (await c.execute("SELECT key, value FROM settings")).rows) out[String(r.key)] = String(r.value);
  return {
    siteTitle: out.siteTitle ?? DEFAULT_SETTINGS.siteTitle, welcomeMessage: out.welcomeMessage ?? DEFAULT_SETTINGS.welcomeMessage,
    acceptingSubmissions: out.acceptingSubmissions ? out.acceptingSubmissions === "true" : DEFAULT_SETTINGS.acceptingSubmissions,
    aiEnabled: out.aiEnabled ? out.aiEnabled === "true" : DEFAULT_SETTINGS.aiEnabled,
  };
}
export async function saveSettings(s: Settings) {
  const c = await db();
  await c.batch(Object.entries(s).map(([k, v]) => ({ sql: "INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", args: [k, String(v)] })), "write");
  return getSettings();
}
