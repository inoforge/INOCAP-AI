"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { request } from "@/lib/client";

export default function AdminLogin() {
  const r = useRouter(); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { await request("/api/admin/login", { method: "POST", body: JSON.stringify({ password }) }); r.replace("/admin"); r.refresh(); }
    catch (er) { setError((er as Error).message); } finally { setBusy(false); }
  }
  return (
    <main className="mx-auto mt-24 max-w-sm px-4">
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-line bg-surface p-6">
        <h1 className="text-xl font-semibold">Admin sign in</h1>
        <Field label="Password"><input type="password" autoFocus className={inputCls} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" loading={busy} className="w-full">{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </main>);
}
