import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { DecisionSchema, Lexicon, ProjectType } from "@/contracts";
import { findVagueTerms } from "@/server/pipeline/rules";
import { GoldCase } from "../eval/metrics";

const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));

const ReplyCase = GoldCase.extend({
  slug: z.string().min(1),
  category: z.enum(["full", "partial", "conflicting", "off_topic"]),
  questionAsked: z.string().min(1),
  reply: z.string().min(1),
  expectedPromotedSlots: z.array(z.string()),
  expectedConflictSlots: z.array(z.string()),
});

const RAW_PII_PATTERN = /(https?:\/\/\S+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i;

describe("data files", () => {
  const slotIdsByType = new Map<string, Set<string>>();

  for (const file of readdirSync("data/schemas").filter((f) => f.endsWith(".json"))) {
    const schema = DecisionSchema.parse(read(`data/schemas/${file}`));
    slotIdsByType.set(schema.projectType, new Set(schema.slots.map((s) => s.id)));

    it(file, () => {
      const ids = schema.slots.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const slot of schema.slots) {
        for (const b of slot.blocks) expect(ids).toContain(b);
        expect(slot.question.friendly.trim().length).toBeGreaterThan(0);
        expect(slot.question.formal.trim().length).toBeGreaterThan(0);
        expect(slot.question.friendly.trim()).not.toBe(slot.question.formal.trim());
        for (const opt of slot.options) {
          expect(opt.trim().length).toBeGreaterThan(0);
          expect(opt.length).toBeLessThanOrEqual(60);
        }
      }
      if (schema.projectType === "website") {
        const deadlineSlot = schema.slots.find((s) => s.id === "deadline");
        expect(deadlineSlot?.question.friendly).toBe("When do you need the site live?");
      }
    });
  }

  it("lexicon", () => {
    const lexicon = Lexicon.parse(read("data/lexicon/vague-terms.json"));
    expect(lexicon.version).toBeGreaterThanOrEqual(4);

    const normalizedTerms = lexicon.terms.map((t) => t.term.trim().toLowerCase());
    expect(new Set(normalizedTerms).size).toBe(normalizedTerms.length);

    expect(findVagueTerms("Build a modern website quickly", lexicon).map((h) => h.term)).toEqual([
      "modern",
      "quickly",
    ]);
    for (const concrete of ["5 pages", "May 20", "$500", "₹25,000"]) {
      expect(findVagueTerms(concrete, lexicon)).toEqual([]);
    }
    expect(
      findVagueTerms("thoda modern aur jaldi se launch, kam budget mein", lexicon).map(
        (h) => h.term,
      ),
    ).toEqual(["thoda modern", "jaldi se", "kam budget"]);
  });

  for (const file of readdirSync("data/eval/gold")
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    it(`eval/gold/${file}`, () => {
      const gold = GoldCase.parse(read(`data/eval/gold/${file}`));
      expect(ProjectType.options).toContain(gold.projectType);
      expect(gold.text).not.toMatch(RAW_PII_PATTERN);

      const validSlots = slotIdsByType.get(gold.projectType);
      expect(validSlots).toBeDefined();
      for (const slot of Object.keys(gold.labels)) {
        expect(validSlots?.has(slot)).toBe(true);
      }
    });
  }

  for (const file of readdirSync("data/eval/replies")
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    it(`eval/replies/${file}`, () => {
      const fixture = ReplyCase.parse(read(`data/eval/replies/${file}`));
      expect(fixture.text).not.toMatch(RAW_PII_PATTERN);
      expect(fixture.questionAsked).not.toMatch(RAW_PII_PATTERN);
      expect(fixture.reply).not.toMatch(RAW_PII_PATTERN);

      const validSlots = slotIdsByType.get(fixture.projectType);
      expect(validSlots).toBeDefined();
      for (const slot of [
        ...Object.keys(fixture.labels),
        ...fixture.expectedPromotedSlots,
        ...fixture.expectedConflictSlots,
      ]) {
        expect(validSlots?.has(slot)).toBe(true);
      }
    });
  }
});
