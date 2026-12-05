import { z } from "zod";
import { CATEGORIES, STATUSES } from "./types";

const base = {
  name: z.string().trim().min(2, "Enter your name (at least 2 characters).").max(100, "Name is too long."),
  email: z.string().trim().max(254, "Email is too long.").email("Enter a valid email address."),
  category: z.enum(CATEGORIES, { message: "Choose a category." }),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters.").max(150, "Subject is too long."),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(5000, "Message is too long (5000 max)."),
};
export const submissionInput = z.object(base);
export const adminCreateInput = z.object({ ...base, status: z.enum(STATUSES).default("new") });
export const adminUpdateInput = z.object({ ...base, status: z.enum(STATUSES) }).partial()
  .refine(v => Object.keys(v).length > 0, "Nothing to update.");
export const settingsInput = z.object({
  siteTitle: z.string().trim().min(1, "Site title is required.").max(60),
  welcomeMessage: z.string().trim().max(300),
  acceptingSubmissions: z.boolean(),
  aiEnabled: z.boolean(),
});

/** Flatten zod issues to { field: message } (first message per field). */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) { const k = String(i.path[0] ?? "form"); if (!out[k]) out[k] = i.message; }
  return out;
}
