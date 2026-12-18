import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { LedgerItem, RejectedClaim } from "@/contracts";
import { LedgerPane } from "./LedgerPane";

describe("LedgerPane", () => {
  it("renders status filter, status text/icon badges, and expands the first unclear decision with A/B readings", () => {
    const html = renderToStaticMarkup(
      createElement(LedgerPane, {
        items: fixture.response.items as LedgerItem[],
        activeSlot: "visual_style",
        onActiveSlotChange: vi.fn(),
        onEditItem: vi.fn(),
      }),
    );

    expect(html).toContain("Decision ledger");
    expect(html).toContain("All statuses");
    expect(html).toContain("Confirmed");
    expect(html).toContain("✓");
    expect(html).toContain("Unclear");
    expect(html).toContain("?");
    expect(html).toContain("Missing");
    expect(html).toContain("!");

    // First unclear item (visual_style) is expanded by default
    expect(html).toContain("modern");
    expect(html).toContain("75% spread");
    expect(html).toContain("clean template theme");
    expect(html).toContain("custom design system with animations");
    expect(html).toContain("Use A");
    expect(html).toContain("Use B");
    expect(html).toContain("Set builder decision");
  });

  it("renders Builder decision controls and Revert when history exists", () => {
    const editedItem: LedgerItem = {
      slot: "deadline",
      label: "Deadline",
      status: "user_set",
      confirmedBy: null,
      value: "2 weeks",
      evidence: null,
      readings: null,
      spread: 0.75,
    };
    const previousItem: LedgerItem = {
      ...editedItem,
      status: "unclear",
      value: null,
    };
    const html = renderToStaticMarkup(
      createElement(LedgerPane, {
        items: [editedItem],
        history: { deadline: previousItem },
        activeSlot: null,
        onActiveSlotChange: vi.fn(),
        onEditItem: vi.fn(),
        onRevertItem: vi.fn(),
      }),
    );

    expect(html).toContain("Builder decision");
    expect(html).toContain("Edit decision");
    expect(html).toContain("Revert");
    expect(html).toContain("No supporting phrase found in the request.");
  });

  it("shows reply provenance badge and reply quote for promoted items", () => {
    const promoted: LedgerItem = {
      slot: "deadline",
      label: "Deadline",
      status: "confirmed",
      confirmedBy: "reply",
      value: "March 15",
      evidence: { quote: "by March 15", start: 0, end: 11, source: "reply" },
      readings: null,
      spread: 0,
    };
    const html = renderToStaticMarkup(
      createElement(LedgerPane, {
        items: [promoted],
        activeSlot: null,
        onActiveSlotChange: vi.fn(),
      }),
    );

    expect(html).toContain("From reply");
    expect(html).toContain("by March 15");
  });

  it("renders rejected claims log when ungrounded claims were discarded", () => {
    const rejected: RejectedClaim[] = [
      { slot: "budget", quote: "$500", reason: "quote not found in source" },
    ];
    const html = renderToStaticMarkup(
      createElement(LedgerPane, {
        items: [],
        rejected,
        activeSlot: null,
        onActiveSlotChange: vi.fn(),
      }),
    );

    expect(html).toContain("Rejected ungrounded claims (1)");
    expect(html).toContain("$500");
    expect(html).toContain("quote not found in source");
  });
});
