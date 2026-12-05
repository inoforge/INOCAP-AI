import { NextResponse } from "next/server";
import { getSettings, getSubmission, setAiResponse } from "@/lib/db";
import { aiConfigured, generateAnswer } from "@/lib/ai";
import { allow, clientIp } from "@/lib/ratelimit";
import { err, serverError } from "@/lib/http";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    if (!allow(`ai:${clientIp(req)}`, 10, 60 * 60 * 1000)) return err(429, "Too many AI requests. Please try again later.");
    const s = await getSubmission(params.id); if (!s) return err(404, "No request found with that reference.");
    if (s.aiResponse) return NextResponse.json({ aiResponse: s.aiResponse });
    if (!(await getSettings()).aiEnabled) return err(503, "AI answers are turned off by the administrator.");
    if (!aiConfigured()) return err(503, "AI is not configured on this server (OPENAI_API_KEY and OPENAI_MODEL are required).");
    let text: string;
    try { text = await generateAnswer(s.category, s.subject, s.message); }
    catch (e) { console.error(e); return err(502, "The AI service could not answer right now. Please try again shortly."); }
    await setAiResponse(s.id, text);
    return NextResponse.json({ aiResponse: text });
  } catch (e) { return serverError(e); }
}
