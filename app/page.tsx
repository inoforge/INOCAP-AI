"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bot, Briefcase, CheckCircle2, GraduationCap, Search, Sparkles, Compass, Wallet } from "lucide-react";
import SubmissionForm from "@/components/SubmissionForm";
import { Alert, Button, inputCls } from "@/components/ui";
import { ApiError, request } from "@/lib/client";
import { CATEGORY_LABEL, STATUS_LABEL, type Category, type PublicSettings, type Status } from "@/lib/types";

type Tracked = { id: string; subject: string; category: Category; status: Status; aiResponse: string | null };
const features = [[Bot, "AI Assistant"], [Briefcase, "Career"], [GraduationCap, "Student"], [Sparkles, "Skills"], [Compass, "Opportunities"], [Wallet, "Finance"]] as const;

export default function Home() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [loadError, setLoadError] = useState("");
  const [tracked, setTracked] = useState<Tracked | null>(null);
  const [lookup, setLookup] = useState(""); const [lookupErr, setLookupErr] = useState(""); const [lookupBusy, setLookupBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false); const [aiErr, setAiErr] = useState("");

  useEffect(() => { request<PublicSettings>("/api/settings").then(setSettings).catch(e => setLoadError(e.message)); }, []);

  async function track(id: string) {
    setLookupBusy(true); setLookupErr("");
    try { setTracked(await request<Tracked>(`/api/submissions/${encodeURIComponent(id.trim())}`)); }
    catch (e) { setLookupErr((e as Error).message); setTracked(null); } finally { setLookupBusy(false); }
  }
  async function askAi() {
    if (!tracked) return; setAiBusy(true); setAiErr("");
    try { const r = await request<{ aiResponse: string }>(`/api/submissions/${tracked.id}/ai`, { method: "POST" }); setTracked({ ...tracked, aiResponse: r.aiResponse }); }
    catch (e) { setAiErr(e instanceof ApiError ? e.message : "Unexpected error."); } finally { setAiBusy(false); }
  }

  return (
    <main>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <span className="text-lg font-semibold">{settings?.siteTitle ?? "INOCAP AI"}</span>
        <a href="/admin" className="text-sm text-muted hover:underline">Admin</a>
      </header>
      <section className="mx-auto max-w-5xl px-4 pb-6 pt-10 sm:px-6">
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">One platform. Multiple intelligent services.</h1>
        <p className="mt-4 max-w-2xl text-muted">{settings?.welcomeMessage ?? "Tell us what you need help with."}</p>
        <ul className="mt-6 flex flex-wrap gap-2">{features.map(([I, t]) => <li key={t} className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-sm"><I className="h-4 w-4 text-brand" aria-hidden />{t}</li>)}</ul>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-5">
        <div className="rounded-xl border border-line bg-surface p-5 lg:col-span-3">
          <h2 className="mb-4 text-lg font-semibold">Send a request</h2>
          {loadError && <Alert>Could not load settings: {loadError}</Alert>}
          {!settings && !loadError && <p className="text-sm text-muted">Loading…</p>}
          {settings && !settings.acceptingSubmissions && <Alert>Requests are currently closed. Please check back later.</Alert>}
          {settings?.acceptingSubmissions && (
            <SubmissionForm submitLabel="Submit request" onSubmit={async v => {
              const r = await request<{ id: string }>("/api/submissions", { method: "POST", body: JSON.stringify(v) });
              setLookup(r.id); await track(r.id);
            }} />)}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-3 text-lg font-semibold">Track a request</h2>
            <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (lookup.trim()) track(lookup); }}>
              <input className={inputCls + " !mt-0"} placeholder="Reference ID" aria-label="Reference ID" value={lookup} onChange={e => setLookup(e.target.value)} />
              <Button type="submit" loading={lookupBusy} aria-label="Look up"><Search className="h-4 w-4" aria-hidden /></Button>
            </form>
            {lookupErr && <div className="mt-3"><Alert>{lookupErr}</Alert></div>}
            {tracked && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-2 text-sm">
                <p className="flex items-center gap-2 font-medium"><CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden />{tracked.subject}</p>
                <p className="text-muted">{CATEGORY_LABEL[tracked.category]} · Status: <b>{STATUS_LABEL[tracked.status]}</b></p>
                <p className="break-all text-xs text-muted">Reference: {tracked.id}<br />Save this to check your request later.</p>
                {tracked.aiResponse ? (
                  <div className="rounded-lg border border-line p-3"><p className="mb-1 text-xs font-semibold uppercase text-brand">AI-generated guidance</p><p className="whitespace-pre-wrap">{tracked.aiResponse}</p></div>
                ) : settings?.aiAvailable ? (
                  <Button variant="ghost" onClick={askAi} loading={aiBusy}>{aiBusy ? "Thinking…" : "Get an AI answer"}</Button>
                ) : <p className="text-xs text-muted">AI answers are not available right now.</p>}
                {aiErr && <Alert>{aiErr}</Alert>}
              </motion.div>)}
          </div>
        </div>
      </section>
    </main>
  );
}
