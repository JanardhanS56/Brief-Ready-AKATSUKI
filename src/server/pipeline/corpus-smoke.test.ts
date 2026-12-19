import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ProjectType } from "@/contracts";
import { maskPII, unmaskResponse } from "@/lib/privacy/mask";
import { composeBrief } from "@/shared/composer";
import { getLexicon, getSchema } from "@/shared/data";
import { classifyProject } from "./classifier";
import { labelSlots } from "./labeler";
import { findVagueTerms } from "./rules";
import { verifyQuote } from "./verifier";
import { compileQuestions } from "@/server/questions/compiler";

type CorpusEntry = {
  id: string;
  projectType: ProjectType;
  text: string;
};

describe("52-request corpus deterministic pipeline stress suite", () => {
  it("processes all 52 corpus requests cleanly with 0 crashes and 0 unsupported Confirmed", () => {
    const dir = "data/corpus";
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort();
    expect(files.length).toBeGreaterThanOrEqual(52);

    const lexicon = getLexicon();
    const startedAt = Date.now();
    let classifiedMatches = 0;

    for (const file of files) {
      const entry = JSON.parse(readFileSync(join(dir, file), "utf8")) as CorpusEntry;
      const { masked, map } = maskPII(entry.text);
      const predictedType = classifyProject(masked);
      if (predictedType === entry.projectType) classifiedMatches += 1;

      const schema = getSchema(entry.projectType);
      const vagueHits = findVagueTerms(masked, lexicon);
      const { items, rejected } = labelSlots({
        text: masked,
        source: "request",
        schema,
        claims: [],
        probe: [],
        vagueHits,
      });

      const questions = compileQuestions(items, schema);
      expect(questions.length, file).toBeLessThanOrEqual(7);

      const unmasked = unmaskResponse(
        {
          mode: "rules_only",
          projectType: entry.projectType,
          items,
          vagueHits,
          questions,
          rejected,
        },
        map,
      );

      for (const item of unmasked.items) {
        expect(item.status).not.toBe("confirmed");
        if (item.evidence) {
          expect(verifyQuote(entry.text, item.evidence, "request")).not.toBeNull();
        }
      }

      const brief = composeBrief(unmasked.items);
      expect(brief.fields.length, file).toBe(schema.slots.length);
    }

    expect(Date.now() - startedAt).toBeLessThan(10_000);
    expect(classifiedMatches).toBeGreaterThanOrEqual(25);
  });
});
