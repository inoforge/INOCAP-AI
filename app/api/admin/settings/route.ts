import { NextResponse } from "next/server";
import { getSettings, saveSettings } from "@/lib/db";
import { settingsInput } from "@/lib/validation";
import { aiConfigured } from "@/lib/ai";
import { invalid, readJson, serverError } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET() { try { return NextResponse.json({ ...(await getSettings()), aiKeyConfigured: aiConfigured() }); } catch (e) { return serverError(e); } }
export async function PUT(req: Request) {
  try {
    const p = settingsInput.safeParse(await readJson(req)); if (!p.success) return invalid(p.error);
    return NextResponse.json({ ...(await saveSettings(p.data)), aiKeyConfigured: aiConfigured() });
  } catch (e) { return serverError(e); }
}
