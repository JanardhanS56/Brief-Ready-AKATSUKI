import { NextResponse } from "next/server";
import { type ProbeSlot, type RawClaim, ReconcileRequest, ReconcileResponse } from "@/contracts";
import { hasLLMConfig } from "@/server/llm/client";
import { runProbe } from "@/server/llm/probe";
import { extractReplyClaims } from "@/server/llm/reply-extractor";
import { checkRateLimitAsync, getClientIp } from "@/server/pipeline/rate-limit";
import { reconcile } from "@/server/pipeline/reconcile";
import { compileQuestions } from "@/server/questions/compiler";
import { getSchema } from "@/shared/data";

const MAX_BODY_BYTES = 65_536;

export async function POST(req: Request) {
  const rate = await checkRateLimitAsync(getClientIp(req), { namespace: "reconcile" });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const contentLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  }

  try {
    const rawBody = await req.text().catch(() => null);
    if (rawBody === null || Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: rawBody === null ? "Invalid request" : "Request too large" },
        { status: rawBody === null ? 400 : 413 },
      );
    }

    let parsedJson: unknown = null;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const body = ReconcileRequest.safeParse(parsedJson);
    if (!body.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { reply, projectType, items } = body.data;
    const schema = getSchema(projectType);

    let claims: RawClaim[] = [];
    let probe: ProbeSlot[] | undefined;
    if (hasLLMConfig()) {
      const [claimsRes, probeRes] = await Promise.allSettled([
        extractReplyClaims(reply, schema, items),
        runProbe(reply, schema),
      ]);
      claims = claimsRes.status === "fulfilled" ? claimsRes.value : [];
      probe = probeRes.status === "fulfilled" ? probeRes.value : [];
    }

    const { items: nextItems, conflicts } = reconcile(reply, items, claims, probe);
    const questions = compileQuestions(nextItems, schema);

    const payload = ReconcileResponse.parse({
      items: nextItems,
      conflicts,
      questions,
    });

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: "Reconciliation failed" }, { status: 500 });
  }
}
