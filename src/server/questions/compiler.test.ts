import { describe, expect, it } from "vitest";
import type { DecisionSchema, LedgerItem } from "@/contracts";
import { compileQuestions } from "./compiler";

const WEBSITE_SCHEMA: DecisionSchema = {
  projectType: "website",
  version: 1,
  slots: [
    {
      id: "deliverable",
      label: "Deliverable",
      criticality: 3,
      blocks: [],
      mergeGroup: null,
      question: { friendly: "What are we building?", formal: "Define the deliverable." },
      options: ["Website", "Web app"],
    },
    {
      id: "deadline",
      label: "Deadline",
      criticality: 3,
      blocks: ["pages", "features"],
      mergeGroup: null,
      question: { friendly: "When do you need it?", formal: "Specify the target deadline." },
      options: ["1 week", "1 month"],
    },
    {
      id: "pages",
      label: "Pages",
      criticality: 3,
      blocks: ["features", "budget"],
      mergeGroup: null,
      question: { friendly: "Which pages do you need?", formal: "List required pages." },
      options: ["1-3 pages", "5+ pages"],
    },
    {
      id: "features",
      label: "Features",
      criticality: 2,
      blocks: ["budget"],
      mergeGroup: null,
      question: { friendly: "What features are needed?", formal: "Specify key features." },
      options: ["Contact form", "CMS"],
    },
    {
      id: "visual_style",
      label: "Visual style",
      criticality: 1,
      blocks: [],
      mergeGroup: null,
      question: { friendly: "What style do you prefer?", formal: "Describe visual style." },
      options: ["Minimal", "Bold"],
    },
    {
      id: "content_owner",
      label: "Content owner",
      criticality: 2,
      blocks: [],
      mergeGroup: "ownership",
      question: { friendly: "Who provides the copy?", formal: "Identify content owner." },
      options: ["Client", "Agency"],
    },
    {
      id: "purpose",
      label: "Purpose",
      criticality: 2,
      blocks: [],
      mergeGroup: null,
      question: { friendly: "What is the main goal?", formal: "State the project purpose." },
      options: ["Leads", "Info"],
    },
    {
      id: "budget",
      label: "Budget",
      criticality: 2,
      blocks: [],
      mergeGroup: null,
      question: { friendly: "What is your budget?", formal: "Specify budget range." },
      options: ["<$2k", "$2k-$5k"],
    },
    {
      id: "acceptance",
      label: "Acceptance",
      criticality: 1,
      blocks: [],
      mergeGroup: "ownership",
      question: { friendly: "Who signs off?", formal: "Define acceptance criteria." },
      options: ["Client lead"],
    },
  ],
};

describe("compileQuestions", () => {
  it("website reference case ranks deadline and pages first", () => {
    const items: LedgerItem[] = [
      {
        slot: "deliverable",
        label: "Deliverable",
        status: "confirmed",
        confirmedBy: "request",
        value: "website",
        evidence: { quote: "website", start: 15, end: 22, source: "request" },
        readings: null,
        spread: 0,
      },
      {
        slot: "visual_style",
        label: "Visual style",
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: { A: "clean minimal", B: "bold interactive" },
        spread: 0.5,
      },
      {
        slot: "deadline",
        label: "Deadline",
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: { A: "1 week", B: "4 weeks" },
        spread: 1,
      },
      {
        slot: "pages",
        label: "Pages",
        status: "missing",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: null,
        spread: 1,
      },
      {
        slot: "features",
        label: "Features",
        status: "missing",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: null,
        spread: 1,
      },
      {
        slot: "content_owner",
        label: "Content owner",
        status: "missing",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: null,
        spread: 1,
      },
      {
        slot: "purpose",
        label: "Purpose",
        status: "missing",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: null,
        spread: 1,
      },
      {
        slot: "budget",
        label: "Budget",
        status: "missing",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: null,
        spread: 1,
      },
      {
        slot: "acceptance",
        label: "Acceptance",
        status: "missing",
        confirmedBy: null,
        value: null,
        evidence: null,
        readings: null,
        spread: 1,
      },
    ];

    const questions = compileQuestions(items, WEBSITE_SCHEMA);
    expect(questions.length).toBeLessThanOrEqual(7);
    expect(questions[0]?.slots).toContain("deadline");
    expect(questions[1]?.slots).toContain("pages");
    expect(questions[0]?.mustAsk).toBe(true);
    expect(questions[0]?.options).toEqual(["1 week", "4 weeks"]);
    expect(questions[0]?.priority).toBe(1);

    const ownershipQ = questions.find((q) => q.id === "q_ownership");
    expect(ownershipQ?.slots).toEqual(["content_owner", "acceptance"]);
  });

  it("quotes the client's concise unclear phrase in compiled questions when evidence is present", () => {
    const items: LedgerItem[] = [
      {
        slot: "deadline",
        label: "Deadline",
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: { quote: "quickly", start: 22, end: 29, source: "request" },
        readings: { A: "within 1 week", B: "within 1 month" },
        spread: 1,
      },
    ];

    const [q] = compileQuestions(items, WEBSITE_SCHEMA);
    expect(q?.text.friendly).toBe('You mentioned "quickly" — When do you need it?');
    expect(q?.text.formal).toBe('Regarding "quickly": Specify the target deadline.');
  });

  it("falls back to schema options when readings are identical or overly verbose prose", () => {
    const items: LedgerItem[] = [
      {
        slot: "deadline",
        label: "Deadline",
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: { quote: "quickly", start: 0, end: 7, source: "request" },
        readings: {
          A: "Implied urgency suggests a short turnaround but no firm date is stated",
          B: "Implied urgency suggests a short turnaround but no firm date is stated",
        },
        spread: 0.5,
      },
    ];

    const [q] = compileQuestions(items, WEBSITE_SCHEMA);
    expect(q?.options).toEqual(["1 week", "1 month"]);
  });
});
