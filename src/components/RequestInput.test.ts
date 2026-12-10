import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MAX_INPUT_CHARS, ProjectType } from "@/contracts";
import { RequestInput } from "./RequestInput";

describe("RequestInput", () => {
  it("renders textarea with 4000-char cap, all project types, and privacy notice", () => {
    const html = renderToStaticMarkup(
      createElement(RequestInput, {
        text: "Build a modern website quickly",
        projectType: "",
        loading: false,
        error: null,
        onTextChange: vi.fn(),
        onProjectTypeChange: vi.fn(),
        onSubmit: vi.fn(),
      }),
    );

    expect(html).toContain(`maxLength="${MAX_INPUT_CHARS}"`);
    expect(html).toContain(`30 / ${MAX_INPUT_CHARS}`);
    expect(html).toContain("Auto-detect from request");
    for (const pt of ProjectType.options) {
      expect(html).toContain(`value="${pt}"`);
    }
    expect(html).toContain("Privacy notice:");
    expect(html).toContain("masked into tokens");
    expect(html).toContain("never stores or logs request text");
  });

  it("renders accessible error alert and loading state", () => {
    const html = renderToStaticMarkup(
      createElement(RequestInput, {
        text: "Hello",
        projectType: "website",
        loading: true,
        error: "Rate limit exceeded",
        onTextChange: vi.fn(),
        onProjectTypeChange: vi.fn(),
        onSubmit: vi.fn(),
      }),
    );

    expect(html).toContain("Analyzing request…");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Rate limit exceeded");
  });
});
