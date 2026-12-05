import { NextResponse } from "next/server";
import { createSubmission, getSettings } from "@/lib/db";
import { submissionInput } from "@/lib/validation";
import { allow, clientIp } from "@/lib/ratelimit";
import { err, invalid, readJson, serverError } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    if (!allow(`sub:${clientIp(req)}`, 10, 60 * 60 * 1000)) return err(429, "Too many submissions. Please try again later.");
    if (!(await getSettings()).acceptingSubmissions) return err(403, "Submissions are currently closed.");
    const parsed = submissionInput.safeParse(await readJson(req));
    if (!parsed.success) return invalid(parsed.error);
    const s = await createSubmission(parsed.data);
    return NextResponse.json({ id: s.id, status: s.status }, { status: 201 });
  } catch (e) { return serverError(e); }
}
