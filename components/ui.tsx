import { Loader2 } from "lucide-react";
export const inputCls = "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/40 aria-[invalid=true]:border-red-500";
export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block text-sm font-medium">{label}{children}{error && <span role="alert" className="mt-1 block text-xs font-normal text-red-600">{error}</span>}</label>;
}
export function Button({ loading, children, variant = "primary", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; variant?: "primary" | "ghost" | "danger" }) {
  const v = { primary: "bg-brand text-white hover:bg-blue-700", ghost: "border border-line hover:bg-brand/10", danger: "bg-red-600 text-white hover:bg-red-700" }[variant];
  return <button {...p} disabled={p.disabled || loading} className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-60 ${v} ${p.className ?? ""}`}>{loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{children}</button>;
}
export const Alert = ({ children }: { children: React.ReactNode }) => <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">{children}</p>;
