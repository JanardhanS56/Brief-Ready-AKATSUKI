import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { Question } from "@/contracts";
import { ClientQuestionsPane } from "./ClientQuestionsPane";

describe("ClientQuestionsPane", () => {
  it("renders question count, tone toggle, priority tags, options, dismiss, and copy action", () => {
    const html = renderToStaticMarkup(
      createElement(ClientQuestionsPane, {
        questions: fixture.response.questions as Question[],
        dismissedCount: 1,
        onDismissQuestion: vi.fn(),
        onRestoreQuestions: vi.fn(),
      }),
    );

    expect(html).toContain("Client questions");
    expect(html).toContain("6");
    expect(html).toContain("Friendly");
    expect(html).toContain("Formal");
    expect(html).toContain("Must ask");
    expect(html).toContain("Restore 1 dismissed");
    expect(html).toContain("Dismiss");
    expect(html).toContain("Copy friendly questions");
    expect(html).toContain("When do you need the site live?");
  });

  it("renders compact empty state when no questions remain", () => {
    const html = renderToStaticMarkup(
      createElement(ClientQuestionsPane, {
        questions: [],
      }),
    );

    expect(html).toContain("No open client questions remaining");
  });
});
