import { NextResponse } from "next/server";
import { getSubmission } from "@/lib/db";
import { err, serverError } from "@/lib/http";
export const dynamic = "force-dynamic";
// Public status lookup by unguessable reference ID. Never returns the email address.
export async function GET(_: Request, { params }: { params: { id: string } }) {
  try {
    const s = await getSubmission(params.id); if (!s) return err(404, "No request found with that reference.");
    return NextResponse.json({ id: s.id, subject: s.subject, category: s.category, status: s.status, aiResponse: s.aiResponse, createdAt: s.createdAt });
  } catch (e) { return serverError(e); }
}
