import { NextResponse } from "next/server";
import { createSubmission, listSubmissions } from "@/lib/db";
import { adminCreateInput } from "@/lib/validation";
import { invalid, readJson, serverError } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const u = new URL(req.url).searchParams;
    return NextResponse.json(await listSubmissions({ q: u.get("q") ?? undefined, status: u.get("status") ?? undefined, category: u.get("category") ?? undefined, page: Number(u.get("page")) || 1, pageSize: Number(u.get("pageSize")) || 10 }));
  } catch (e) { return serverError(e); }
}
export async function POST(req: Request) {
  try {
    const p = adminCreateInput.safeParse(await readJson(req)); if (!p.success) return invalid(p.error);
    return NextResponse.json(await createSubmission(p.data), { status: 201 });
  } catch (e) { return serverError(e); }
}
