import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { LedgerItem, VagueHit } from "@/contracts";
import { HighlightedRequest } from "./HighlightedRequest";

describe("HighlightedRequest", () => {
  it("renders marks for evidence and vagueHits and flags the active slot", () => {
    const html = renderToStaticMarkup(
      createElement(HighlightedRequest, {
        text: fixture.text,
        items: fixture.response.items as LedgerItem[],
        vagueHits: fixture.response.vagueHits as VagueHit[],
        activeSlot: "visual_style",
        onActiveSlotChange: vi.fn(),
      }),
    );

    expect(html).toContain('data-slots="visual_style"');
    expect(html).toContain('data-active="true"');
    expect(html).toContain('data-slots="deliverable"');
    expect(html).toContain('data-active="false"');
    expect(html).toContain("Vague wording: modern");
    expect(html).toContain("Confirmed quote");
  });
});
