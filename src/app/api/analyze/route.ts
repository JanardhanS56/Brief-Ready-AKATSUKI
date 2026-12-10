import { NextResponse } from "next/server";
import fixture from "@/contracts/fixtures/bakery.json";
import { AnalyzeRequest, AnalyzeResponse } from "@/contracts";

// Returns the fixture until the real pipeline is wired (janardhan).
export async function POST(req: Request) {
  const body = AnalyzeRequest.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  return NextResponse.json(AnalyzeResponse.parse(fixture.response));
}
