import type { Category } from "./types";
export const aiConfigured = () => !!process.env.OPENAI_API_KEY && !!process.env.OPENAI_MODEL;

const FOCUS: Record<Category, string> = {
  general: "Answer helpfully and concisely.",
  career: "Give practical career guidance (CVs, interviews, applications).",
  student: "Give practical study and academic planning help.",
  skills: "Suggest a learning path. Do not invent specific courses, certificates or providers.",
  opportunities: "Help the user prepare for opportunities. Do not invent specific job listings.",
  finance: "Give educational budgeting and savings guidance only. You are not a licensed financial advisor; guarantee nothing.",
};
/** Server-side call to OpenAI. Model and key come only from env (OPENAI_MODEL / OPENAI_API_KEY). */
export async function generateAnswer(category: Category, subject: string, message: string): Promise<string> {
  if (!aiConfigured()) throw new Error("AI is not configured on this server.");
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST", signal: AbortSignal.timeout(30_000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL, messages: [
      { role: "system", content: `You are INOCAP AI, a helpful assistant. ${FOCUS[category]} Label your answer as AI-generated guidance.` },
      { role: "user", content: `Subject: ${subject}\n\n${message}` }] }),
  });
  if (!res.ok) throw new Error(`AI provider returned ${res.status}.`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new Error("AI provider returned an empty answer.");
  return text.trim();
}
