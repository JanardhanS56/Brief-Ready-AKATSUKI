import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { LedgerItem, Question } from "@/contracts";
import { BriefEditorPane } from "./BriefEditorPane";

describe("BriefEditorPane", () => {
  it("renders Draft Brief heading, checklist count, and client questions", () => {
    const html = renderToStaticMarkup(
      createElement(BriefEditorPane, {
        items: fixture.response.items as LedgerItem[],
        questions: fixture.response.questions as Question[],
        onDismissQuestion: vi.fn(),
      }),
    );

    expect(html).toContain("Draft Brief (Editable)");
    expect(html).toContain("1 checklist item");
    expect(html).toContain("Copy brief (Markdown)");
    expect(html).toContain("Copy brief (Plain)");
    expect(html).toContain("Client Questions (6)");
    expect(html).toContain("Friendly");
    expect(html).toContain("Formal");
    expect(html).toContain("Copy friendly questions");
    expect(html).toContain("Dismiss");
  });
});
