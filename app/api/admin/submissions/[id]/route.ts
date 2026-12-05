import { NextResponse } from "next/server";
import { deleteSubmission, updateSubmission } from "@/lib/db";
import { adminUpdateInput } from "@/lib/validation";
import { err, invalid, readJson, serverError } from "@/lib/http";
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const p = adminUpdateInput.safeParse(await readJson(req)); if (!p.success) return invalid(p.error);
    const s = await updateSubmission(params.id, p.data); return s ? NextResponse.json(s) : err(404, "Record not found.");
  } catch (e) { return serverError(e); }
}
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try { return (await deleteSubmission(params.id)) ? NextResponse.json({ ok: true }) : err(404, "Record not found."); }
  catch (e) { return serverError(e); }
}
