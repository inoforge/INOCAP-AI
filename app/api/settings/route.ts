import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";
import { aiConfigured } from "@/lib/ai";
import { serverError } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET() {
  try { const s = await getSettings(); return NextResponse.json({ ...s, aiAvailable: s.aiEnabled && aiConfigured() }); }
  catch (e) { return serverError(e); }
}
