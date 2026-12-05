"use client";
import { useState } from "react";
import { CATEGORIES, CATEGORY_LABEL, STATUSES, STATUS_LABEL, type Category, type Status, type Submission } from "@/lib/types";
import { ApiError } from "@/lib/client";
import { Alert, Button, Field, inputCls } from "./ui";

export type FormValues = { name: string; email: string; category: Category; subject: string; message: string; status?: Status };
export const emptyForm: FormValues = { name: "", email: "", category: "general", subject: "", message: "" };
export const fromSubmission = (s: Submission): FormValues => ({ name: s.name, email: s.email, category: s.category, subject: s.subject, message: s.message, status: s.status });

/** Shared by the public page and the admin create/edit dialog. Server-side validation errors are shown per field. */
export default function SubmissionForm({ initial = emptyForm, showStatus = false, submitLabel, onSubmit }: {
  initial?: FormValues; showStatus?: boolean; submitLabel: string; onSubmit: (v: FormValues) => Promise<void>;
}) {
  const [v, setV] = useState<FormValues>(initial);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const set = <K extends keyof FormValues>(k: K, val: FormValues[K]) => setV(p => ({ ...p, [k]: val }));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setFields({});
    try { await onSubmit(v); }
    catch (er) { if (er instanceof ApiError) { setFields(er.fields); setError(er.message); } else setError("Unexpected error."); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={fields.name}><input className={inputCls} value={v.name} aria-invalid={!!fields.name} onChange={e => set("name", e.target.value)} autoComplete="name" /></Field>
        <Field label="Email" error={fields.email}><input type="email" className={inputCls} value={v.email} aria-invalid={!!fields.email} onChange={e => set("email", e.target.value)} autoComplete="email" /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" error={fields.category}>
          <select className={inputCls} value={v.category} onChange={e => set("category", e.target.value as Category)}>{CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></Field>
        {showStatus && <Field label="Status" error={fields.status}>
          <select className={inputCls} value={v.status ?? "new"} onChange={e => set("status", e.target.value as Status)}>{STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></Field>}
      </div>
      <Field label="Subject" error={fields.subject}><input className={inputCls} value={v.subject} aria-invalid={!!fields.subject} onChange={e => set("subject", e.target.value)} /></Field>
      <Field label="Message" error={fields.message}><textarea rows={5} className={inputCls} value={v.message} aria-invalid={!!fields.message} onChange={e => set("message", e.target.value)} /></Field>
      {error && !Object.keys(fields).length && <Alert>{error}</Alert>}
      <Button type="submit" loading={busy} className="w-full sm:w-auto">{busy ? "Saving…" : submitLabel}</Button>
    </form>);
}
