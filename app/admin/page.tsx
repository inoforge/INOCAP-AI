"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Pencil, Plus, Trash2, X } from "lucide-react";
import SubmissionForm, { emptyForm, fromSubmission } from "@/components/SubmissionForm";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { ApiError, request } from "@/lib/client";
import { CATEGORIES, CATEGORY_LABEL, STATUSES, STATUS_LABEL, type Settings, type Stats, type Status, type Submission, type SubmissionList } from "@/lib/types";

type Editor = { mode: "create" } | { mode: "edit"; item: Submission } | null;
const badge: Record<Status, string> = { new: "bg-blue-100 text-blue-800", in_progress: "bg-amber-100 text-amber-800", resolved: "bg-green-100 text-green-800", archived: "bg-gray-200 text-gray-700" };

export default function Admin() {
  const router = useRouter();
  const [tab, setTab] = useState<"records" | "settings">("records");
  const [stats, setStats] = useState<Stats | null>(null);
  const [list, setList] = useState<SubmissionList | null>(null);
  const [q, setQ] = useState(""); const [dq, setDq] = useState(""); const [status, setStatus] = useState(""); const [category, setCategory] = useState(""); const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [editor, setEditor] = useState<Editor>(null);

  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const guard = useCallback((e: unknown) => { if (e instanceof ApiError && e.status === 401) router.replace("/admin/login"); else setError((e as Error).message); }, [router]);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const p = new URLSearchParams({ page: String(page) }); if (dq) p.set("q", dq); if (status) p.set("status", status); if (category) p.set("category", category);
      const [l, s] = await Promise.all([request<SubmissionList>(`/api/admin/submissions?${p}`), request<Stats>("/api/admin/stats")]);
      setList(l); setStats(s);
    } catch (e) { guard(e); } finally { setLoading(false); }
  }, [page, dq, status, category, guard]);
  useEffect(() => { load(); }, [load]);

  async function remove(s: Submission) {
    if (!confirm(`Delete "${s.subject}"? This cannot be undone.`)) return;
    try { await request(`/api/admin/submissions/${s.id}`, { method: "DELETE" }); await load(); } catch (e) { guard(e); }
  }
  async function setRowStatus(s: Submission, next: Status) {
    try { await request(`/api/admin/submissions/${s.id}`, { method: "PATCH", body: JSON.stringify({ status: next }) }); await load(); } catch (e) { guard(e); }
  }
  async function logout() { await request("/api/admin/logout", { method: "POST" }); router.replace("/admin/login"); }
  const pages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Admin dashboard</h1>
        <div className="flex gap-2"><a href="/" className="rounded-lg border border-line px-3 py-2 text-sm">View site</a><Button variant="ghost" onClick={logout}><LogOut className="h-4 w-4" aria-hidden />Sign out</Button></div>
      </header>

      <section aria-label="Summary" className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        {[["Total", stats?.total], ["Last 7 days", stats?.last7Days], ["AI answered", stats?.aiAnswered], ...STATUSES.map(s => [STATUS_LABEL[s], stats?.byStatus[s]] as const)].map(([l, n]) => (
          <div key={String(l)} className="rounded-xl border border-line bg-surface p-4"><p className="text-xs text-muted">{l}</p><p className="mt-1 text-2xl font-semibold">{n ?? "–"}</p></div>))}
      </section>

      <div className="mb-4 flex gap-2 border-b border-line" role="tablist">
        {(["records", "settings"] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm capitalize ${tab === t ? "border-b-2 border-brand font-medium" : "text-muted"}`}>{t}</button>)}
      </div>

      {error && <div className="mb-4"><Alert>{error}</Alert></div>}

      {tab === "records" && (<>
        <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
          <input className={inputCls + " !mt-0"} placeholder="Search name, email, subject, message…" aria-label="Search" value={q} onChange={e => setQ(e.target.value)} />
          <select aria-label="Filter by status" className={inputCls + " !mt-0"} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
          <select aria-label="Filter by category" className={inputCls + " !mt-0"} value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select>
          <Button onClick={() => setEditor({ mode: "create" })}><Plus className="h-4 w-4" aria-hidden />New record</Button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted"><tr><th className="p-3">Submitted</th><th className="p-3">From</th><th className="p-3">Subject</th><th className="p-3">Category</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr></thead>
            <tbody>
              {loading && !list && <tr><td colSpan={6} className="p-6 text-center text-muted">Loading…</td></tr>}
              {list?.items.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted">No records match your filters.</td></tr>}
              {list?.items.map(s => (
                <tr key={s.id} className="border-b border-line last:border-0 align-top">
                  <td className="whitespace-nowrap p-3 text-muted">{new Date(s.createdAt).toLocaleDateString()}</td>
                  <td className="p-3"><div className="font-medium">{s.name}</div><div className="text-xs text-muted">{s.email}</div></td>
                  <td className="max-w-xs p-3"><div className="font-medium">{s.subject}</div><div className="line-clamp-2 text-xs text-muted">{s.message}</div></td>
                  <td className="p-3">{CATEGORY_LABEL[s.category]}</td>
                  <td className="p-3"><select aria-label={`Status for ${s.subject}`} value={s.status} onChange={e => setRowStatus(s, e.target.value as Status)} className={`rounded-full px-2 py-1 text-xs font-medium ${badge[s.status]}`}>{STATUSES.map(x => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}</select></td>
                  <td className="whitespace-nowrap p-3 text-right"><button aria-label={`Edit ${s.subject}`} className="p-2" onClick={() => setEditor({ mode: "edit", item: s })}><Pencil className="h-4 w-4" /></button><button aria-label={`Delete ${s.subject}`} className="p-2 text-red-600" onClick={() => remove(s)}><Trash2 className="h-4 w-4" /></button></td>
                </tr>))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-muted">
          <span>{list ? `${list.total} record${list.total === 1 ? "" : "s"}` : ""}{loading && list ? " · refreshing…" : ""}</span>
          <div className="flex items-center gap-2"><Button variant="ghost" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button><span>Page {page} of {pages}</span><Button variant="ghost" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</Button></div>
        </div>
      </>)}

      {tab === "settings" && <SettingsPanel onError={guard} />}

      {editor && (
        <div role="dialog" aria-modal="true" aria-label={editor.mode === "create" ? "New record" : "Edit record"} className="fixed inset-0 z-10 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <div className="mt-8 w-full max-w-xl rounded-xl bg-surface p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{editor.mode === "create" ? "New record" : "Edit record"}</h2><button aria-label="Close" onClick={() => setEditor(null)}><X className="h-5 w-5" /></button></div>
            <SubmissionForm showStatus submitLabel={editor.mode === "create" ? "Create record" : "Save changes"}
              initial={editor.mode === "edit" ? fromSubmission(editor.item) : { ...emptyForm, status: "new" }}
              onSubmit={async v => {
                if (editor.mode === "create") await request("/api/admin/submissions", { method: "POST", body: JSON.stringify(v) });
                else await request(`/api/admin/submissions/${editor.item.id}`, { method: "PATCH", body: JSON.stringify(v) });
                setEditor(null); await load();
              }} />
          </div>
        </div>)}
    </main>);
}

function SettingsPanel({ onError }: { onError: (e: unknown) => void }) {
  const [s, setS] = useState<(Settings & { aiKeyConfigured: boolean }) | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({}); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { request<Settings & { aiKeyConfigured: boolean }>("/api/admin/settings").then(setS).catch(onError); }, [onError]);
  if (!s) return <p className="text-sm text-muted">Loading settings…</p>;
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!s) return; setBusy(true); setMsg(""); setFields({});
    try { const { aiKeyConfigured: _k, ...body } = s; void _k; setS(await request("/api/admin/settings", { method: "PUT", body: JSON.stringify(body) })); setMsg("Settings saved."); }
    catch (er) { if (er instanceof ApiError && er.fields && Object.keys(er.fields).length) setFields(er.fields); else onError(er); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="max-w-xl space-y-4 rounded-xl border border-line bg-surface p-5">
      <Field label="Site title" error={fields.siteTitle}><input className={inputCls} value={s.siteTitle} onChange={e => setS({ ...s, siteTitle: e.target.value })} /></Field>
      <Field label="Welcome message" error={fields.welcomeMessage}><textarea rows={3} className={inputCls} value={s.welcomeMessage} onChange={e => setS({ ...s, welcomeMessage: e.target.value })} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.acceptingSubmissions} onChange={e => setS({ ...s, acceptingSubmissions: e.target.checked })} />Accept new public submissions</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.aiEnabled} onChange={e => setS({ ...s, aiEnabled: e.target.checked })} />Allow AI answers {s.aiKeyConfigured ? "" : "(OPENAI_API_KEY / OPENAI_MODEL not set on the server)"}</label>
      {msg && <p role="status" className="text-sm text-green-700">{msg}</p>}
      <Button type="submit" loading={busy}>Save settings</Button>
    </form>);
}
