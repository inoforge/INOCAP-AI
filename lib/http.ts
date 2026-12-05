import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { fieldErrors } from "./validation";
export const err = (status: number, error: string, extra: object = {}) => NextResponse.json({ error, ...extra }, { status });
export const invalid = (e: ZodError) => err(400, "Please fix the highlighted fields.", { fields: fieldErrors(e) });
export async function readJson(req: Request): Promise<unknown> { try { return await req.json(); } catch { return undefined; } }
export const serverError = (e: unknown) => { console.error(e); return err(500, "Something went wrong on the server. Please try again."); };
