import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { Question } from "@/contracts";
import { formatQuestionsMessage } from "./clipboard";

describe("formatQuestionsMessage", () => {
  it("formats friendly and formal client question messages with lettered options", () => {
    const questions = fixture.response.questions as Question[];

    const friendly = formatQuestionsMessage(questions, "friendly");
    expect(friendly).toContain("Hi! Thanks for reaching out");
    expect(friendly).toContain("protect your budget");
    expect(friendly).toContain(
      "1. When do you need the site live? (a) within a week (b) within a month (c) a specific date (d) Other / not sure yet",
    );
    expect(friendly).toContain("6. Do you have a budget range in mind?");

    const formal = formatQuestionsMessage(questions, "formal");
    expect(formal).toContain("Hello, thank you for sharing your project details.");
    expect(formal).toContain("protect your scope");
    expect(formal).toContain("1. When do you need the site live?");
  });

  it("returns empty string when no questions remain", () => {
    expect(formatQuestionsMessage([], "friendly")).toBe("");
  });
});
