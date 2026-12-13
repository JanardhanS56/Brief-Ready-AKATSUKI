import { afterEach, describe, expect, it, vi } from "vitest";
import * as extractorModule from "@/server/llm/extractor";
import * as probeModule from "@/server/llm/probe";
import { getSchema } from "@/shared/data";
import { runExtractAndProbe } from "./llm-stages";

describe("runExtractAndProbe", () => {
  const schema = getSchema("website");

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns full claims and probe readings when both calls succeed", async () => {
    const claims = [{ slot: "deliverable", value: "website", quote: "website", start: 8, end: 15 }];
    const probe = [
      {
        slot: "deliverable",
        a: { value: "website", normalized: "website", effort: 2, quote: "website" },
        b: { value: "website", normalized: "website", effort: 2, quote: "website" },
      },
    ];
    vi.spyOn(extractorModule, "extractClaims").mockResolvedValueOnce(claims);
    vi.spyOn(probeModule, "runProbe").mockResolvedValueOnce(probe);

    const res = await runExtractAndProbe("Build a website", schema);
    expect(res).toEqual({ mode: "full", claims, probe, probeFailed: false });
  });

  it("preserves extractClaims with empty probe when runProbe rejects", async () => {
    const claims = [{ slot: "deliverable", value: "website", quote: "website", start: 8, end: 15 }];
    vi.spyOn(extractorModule, "extractClaims").mockResolvedValueOnce(claims);
    vi.spyOn(probeModule, "runProbe").mockRejectedValueOnce(new Error("400 json_validate_failed"));

    const res = await runExtractAndProbe("Build a website", schema);
    expect(res).toEqual({ mode: "full", claims, probe: [], probeFailed: true });
  });

  it("falls back to rules_only and preserves extractError when extractClaims rejects", async () => {
    const err = new Error("404 model_not_found");
    vi.spyOn(extractorModule, "extractClaims").mockRejectedValueOnce(err);
    vi.spyOn(probeModule, "runProbe").mockRejectedValueOnce(new Error("probe failed"));

    const res = await runExtractAndProbe("Build a website", schema);
    expect(res).toEqual({
      mode: "rules_only",
      claims: [],
      probe: [],
      probeFailed: true,
      extractError: err,
    });
  });
});
