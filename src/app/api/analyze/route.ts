import { NextResponse } from "next/server";
import { AnalyzeRequest, AnalyzeResponse, type ProbeSlot, type RawClaim } from "@/contracts";
import { classifyProject } from "@/server/pipeline/classifier";
import { labelSlots } from "@/server/pipeline/labeler";
import { runExtractAndProbe } from "@/server/pipeline/llm-stages";
import { checkRateLimitAsync, getClientIp, MAX_BODY_BYTES } from "@/server/pipeline/rate-limit";
import { findVagueTerms, parseEntities } from "@/server/pipeline/rules";
import { segment } from "@/server/pipeline/segmenter";
import { compileQuestions } from "@/server/questions/compiler";
import { getLexicon, getSchema } from "@/shared/data";

export async function POST(req: Request) {
  const rate = await checkRateLimitAsync(getClientIp(req), { namespace: "analyze" });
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

    const body = AnalyzeRequest.safeParse(parsedJson);
    if (!body.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { text } = body.data;
    segment(text);
    const vagueHits = findVagueTerms(text, getLexicon());
    parseEntities(text);

    const projectType = body.data.projectType ?? classifyProject(text);
    const schema = getSchema(projectType);

    let mode: AnalyzeResponse["mode"] = "rules_only";
    let claims: RawClaim[] = [];
    let probe: ProbeSlot[] = [];

    if (process.env.GROQ_API_KEY?.trim()) {
      const llm = await runExtractAndProbe(text, schema);
      mode = llm.mode;
      claims = llm.claims;
      probe = llm.probe;
    }

    const { items, rejected } = labelSlots({
      text,
      source: "request",
      schema,
      claims,
      probe,
      vagueHits,
    });
    const questions = compileQuestions(items, schema);

    const payload = AnalyzeResponse.parse({
      mode,
      projectType,
      items,
      vagueHits,
      questions,
      rejected,
    });

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
