import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { Conflict, LedgerItem } from "@/contracts";
import { ReplyReconcilePane } from "./ReplyReconcilePane";

describe("ReplyReconcilePane", () => {
  it("renders paste-reply box, promotion status, and conflict choices", () => {
    const conflicts: Conflict[] = [
      {
        slot: "deliverable",
        existing: "website",
        incoming: "ecommerce store",
        evidence: { quote: "online store", start: 10, end: 22, source: "reply" },
      },
    ];

    const html = renderToStaticMarkup(
      createElement(ReplyReconcilePane, {
        replyText: "Actually we want an online store.",
        loading: false,
        error: null,
        items: fixture.response.items as LedgerItem[],
        conflicts,
        promotedCount: 2,
        onReplyTextChange: vi.fn(),
        onReconcile: vi.fn(),
        onKeepExisting: vi.fn(),
        onAcceptReply: vi.fn(),
      }),
    );

    expect(html).toContain("Reconcile client reply");
    expect(html).toContain("Promoted 2 items from client reply.");
    expect(html).toContain("Conflicts to resolve (1)");
    expect(html).toContain("Deliverable type");
    expect(html).toContain("website");
    expect(html).toContain("ecommerce store");
    expect(html).toContain("online store");
    expect(html).toContain("Keep current");
    expect(html).toContain("Use client reply");
  });
});
