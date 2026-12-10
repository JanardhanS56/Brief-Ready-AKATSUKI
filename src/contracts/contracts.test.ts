import { describe, expect, it } from "vitest";
import fixture from "./fixtures/bakery.json";
import { AnalyzeResponse } from "./index";

describe("bakery fixture", () => {
  it("matches the contract", () => {
    expect(() => AnalyzeResponse.parse(fixture.response)).not.toThrow();
  });

  it("quotes are exact spans", () => {
    for (const { evidence } of fixture.response.items) {
      if (evidence) expect(fixture.text.slice(evidence.start, evidence.end)).toBe(evidence.quote);
    }
  });
});
