import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { LedgerItem } from "@/contracts";
import { TBC } from "@/shared/composer";
import { buildBriefDocument } from "./tiptap-provenance";

describe("buildBriefDocument", () => {
  it("builds TipTap JSONContent from composeBrief with provenance marks", () => {
    const items = fixture.response.items as LedgerItem[];
    const doc = buildBriefDocument(items);

    expect(doc.type).toBe("doc");
    expect(doc.content?.[0]).toMatchObject({
      type: "heading",
      content: [{ type: "text", text: "Project Brief" }],
    });

    const deliverablePara = doc.content?.[1];
    expect(deliverablePara?.type).toBe("paragraph");
    expect(deliverablePara?.content?.[0]).toMatchObject({
      text: "Deliverable type: ",
      marks: [{ type: "bold" }],
    });
    expect(deliverablePara?.content?.[1]).toMatchObject({
      text: "website",
      marks: [
        {
          type: "provenance",
          attrs: {
            slot: "deliverable",
            status: "confirmed",
            source: "request",
            quote: "website",
          },
        },
      ],
    });

    const visualPara = doc.content?.[2];
    expect(visualPara?.content?.[1]).toMatchObject({
      text: TBC,
      marks: [
        {
          type: "provenance",
          attrs: {
            slot: "visual_style",
            status: "unclear",
            source: "request",
            quote: "modern",
          },
        },
      ],
    });
  });

  it("marks user_set builder decisions with builder provenance", () => {
    const items: LedgerItem[] = [
      {
        slot: "deadline",
        label: "Deadline",
        status: "user_set",
        confirmedBy: null,
        value: "2 weeks",
        evidence: { quote: "quickly", start: 23, end: 30, source: "request" },
        readings: null,
        spread: 0.75,
      },
    ];
    const doc = buildBriefDocument(items);
    const para = doc.content?.[1];
    expect(para?.content?.[1]).toMatchObject({
      text: "2 weeks (Builder decision)",
      marks: [
        {
          type: "provenance",
          attrs: {
            slot: "deadline",
            status: "user_set",
            source: "builder",
            quote: "quickly",
          },
        },
      ],
    });
  });
});
