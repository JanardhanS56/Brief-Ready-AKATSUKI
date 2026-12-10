import { NextResponse } from "next/server";
import { AnalyzeRequest, AnalyzeResponse, type ProbeSlot, type RawClaim } from "@/contracts";
import { extractClaims } from "@/server/llm/extractor";
import { runProbe } from "@/server/llm/probe";
import { classifyProject } from "@/server/pipeline/classifier";
import { labelSlots } from "@/server/pipeline/labeler";
import { findVagueTerms, parseEntities } from "@/server/pipeline/rules";
import { segment } from "@/server/pipeline/segmenter";
import { compileQuestions } from "@/server/questions/compiler";
import { getLexicon, getSchema } from "@/shared/data";

export async function POST(req: Request) {
  const body = AnalyzeRequest.safeParse(await req.json().catch(() => null));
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
    try {
      [claims, probe] = await Promise.all([extractClaims(text, schema), runProbe(text, schema)]);
      mode = "full";
    } catch {
      claims = [];
      probe = [];
      mode = "rules_only";
    }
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
}
