import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DecisionSchema, Lexicon } from "@/contracts";

const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));

describe("data files", () => {
  for (const file of readdirSync("data/schemas").filter((f) => f.endsWith(".json"))) {
    it(file, () => {
      const schema = DecisionSchema.parse(read(`data/schemas/${file}`));
      const ids = schema.slots.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const slot of schema.slots) for (const b of slot.blocks) expect(ids).toContain(b);
    });
  }
  it("lexicon", () => {
    expect(() => Lexicon.parse(read("data/lexicon/vague-terms.json"))).not.toThrow();
  });
});
