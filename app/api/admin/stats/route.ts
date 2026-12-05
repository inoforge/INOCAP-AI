import { NextResponse } from "next/server";
import { getStats } from "@/lib/db";
import { serverError } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET() { try { return NextResponse.json(await getStats()); } catch (e) { return serverError(e); } }
