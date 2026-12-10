import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { AnalyzeResponse } from "@/contracts";
import { BriefWorkspace } from "./BriefWorkspace";

describe("BriefWorkspace", () => {
  it("renders empty onboarding prompt and skip link before analysis", () => {
    const html = renderToStaticMarkup(createElement(BriefWorkspace));
    expect(html).toContain("Skip to main content");
    expect(html).toContain("BriefReady");
    expect(html).toContain("Save draft locally on this device");
    expect(html).toContain("Three-pane review appears here after analysis");
  });

  it("renders three responsive panes and header counts when analysis is present", () => {
    const html = renderToStaticMarkup(
      createElement(BriefWorkspace, {
        initialRequestText: fixture.text,
        initialAnalysis: fixture.response as AnalyzeResponse,
      }),
    );

    expect(html).toContain("1 Confirmed");
    expect(html).toContain("2 Unclear");
    expect(html).toContain("6 Missing");
    expect(html).toContain("Website");
    expect(html).toContain("Original Request");
    expect(html).toContain("Decision Ledger");
    expect(html).toContain("Draft Brief");
    expect(html).toContain("grid-cols-1 gap-5 lg:grid-cols-12");
    expect(html).toContain("To be confirmed");
    expect(html).toContain("Reconcile client reply");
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
