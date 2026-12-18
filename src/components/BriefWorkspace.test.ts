import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { AnalyzeResponse } from "@/contracts";
import { BriefWorkspace } from "./BriefWorkspace";

describe("BriefWorkspace", () => {
  it("renders editorial hero, request input, privacy summary, and skip link before analysis", () => {
    const html = renderToStaticMarkup(createElement(BriefWorkspace));
    expect(html).toContain("Skip to main content");
    expect(html).toContain("BriefReady");
    expect(html).toContain("Messy request.");
    expect(html).toContain("Clear brief.");
    expect(html).toContain("How it works");
    expect(html).toContain("Privacy");
    expect(html).toContain("Save draft on this device");
    expect(html).toContain("Supported personal details are masked before analysis");
    expect(html).not.toContain("Three-pane review appears here after analysis");
  });

  it("renders tabbed two-column workspace and header counts when analysis is present", () => {
    const html = renderToStaticMarkup(
      createElement(BriefWorkspace, {
        initialRequestText: fixture.text,
        initialAnalysis: fixture.response as AnalyzeResponse,
      }),
    );

    expect(html).toContain("Edit request");
    expect(html).toContain("New request");
    expect(html).toContain("1 Confirmed");
    expect(html).toContain("2 Unclear");
    expect(html).toContain("6 Missing");
    expect(html).toContain("Website");
    expect(html).toContain("Review");
    expect(html).toContain("Client questions");
    expect(html).toContain("Client reply");
    expect(html).toContain("Original Request");
    expect(html).toContain("Decision ledger");
    expect(html).toContain("Draft brief");
    expect(html).toContain('data-testid="review-workspace"');
    expect(html).toContain("Copy brief");
    expect(html).toContain("Checklist");
  });

  it("renders rules_only fallback notice when analysis mode is rules_only", () => {
    const rulesOnlyAnalysis: AnalyzeResponse = {
      ...(fixture.response as AnalyzeResponse),
      mode: "rules_only",
    };
    const html = renderToStaticMarkup(
      createElement(BriefWorkspace, {
        initialRequestText: fixture.text,
        initialAnalysis: rulesOnlyAnalysis,
      }),
    );

    expect(html).toContain("Rules-only fallback mode:");
    expect(html).toContain("Rules-only fallback");
  });
});
