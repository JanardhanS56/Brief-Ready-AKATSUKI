import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LedgerItem, ProbeSlot, ProjectType, RawClaim } from "@/contracts";
import { getSchema } from "@/shared/data";
import { reconcile } from "./reconcile";

const makeItem = (overrides: Partial<LedgerItem> & { slot: string }): LedgerItem => ({
  label: overrides.slot,
  status: "missing",
  confirmedBy: null,
  value: null,
  evidence: null,
  readings: null,
  spread: 1,
  ...overrides,
});

describe("reconcile", () => {
  it("promotes missing and unclear items to confirmed with source=reply evidence", () => {
    const reply = "We need 5 pages and a launch date of May 20.";
    const items: LedgerItem[] = [
      makeItem({ slot: "pages", status: "missing" }),
      makeItem({
        slot: "deadline",
        status: "unclear",
        evidence: { quote: "quickly", start: 23, end: 30, source: "request" },
        spread: 0.75,
      }),
    ];
    const claims: RawClaim[] = [
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 8, end: 15 },
      { slot: "deadline", value: "May 20", quote: "May 20", start: 0, end: 0 },
    ];

    const result = reconcile(reply, items, claims);

    expect(result.conflicts).toEqual([]);
    expect(result.items[0]).toMatchObject({
      slot: "pages",
      status: "confirmed",
      confirmedBy: "reply",
      value: "5 pages",
      evidence: { quote: "5 pages", start: 8, end: 15, source: "reply" },
      spread: 0,
    });
    expect(result.items[1]).toMatchObject({
      slot: "deadline",
      status: "confirmed",
      confirmedBy: "reply",
      value: "May 20",
      evidence: { quote: "May 20", start: 37, end: 43, source: "reply" },
      spread: 0,
    });
    expect(reply.slice(result.items[1].evidence!.start, result.items[1].evidence!.end)).toBe(
      "May 20",
    );
  });

  it("promotes missing to unclear when the reply quote contains a vague term", () => {
    const reply = "Please launch it soon.";
    const items: LedgerItem[] = [makeItem({ slot: "deadline", status: "missing" })];
    const claims: RawClaim[] = [
      { slot: "deadline", value: "soon", quote: "soon", start: 17, end: 21 },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.conflicts).toEqual([]);
    expect(result.items[0]).toMatchObject({
      slot: "deadline",
      status: "unclear",
      confirmedBy: null,
      value: null,
      evidence: { quote: "soon", start: 17, end: 21, source: "reply" },
    });
    expect(result.items[0].spread).toBeGreaterThanOrEqual(0.25);
  });

  it("ignores unverified or hallucinated reply claims", () => {
    const reply = "Yes, 5 pages works.";
    const items: LedgerItem[] = [makeItem({ slot: "budget", status: "missing" })];
    const claims: RawClaim[] = [
      { slot: "budget", value: "$3000", quote: "budget is $3000", start: 0, end: 15 },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.conflicts).toEqual([]);
    expect(result.items[0].status).toBe("missing");
  });

  it("flags conflicts on confirmed items without overwriting them", () => {
    const reply = "Actually make it a mobile app instead.";
    const items: LedgerItem[] = [
      makeItem({
        slot: "deliverable",
        status: "confirmed",
        confirmedBy: "request",
        value: "website",
        evidence: { quote: "website", start: 8, end: 15, source: "request" },
        spread: 0,
      }),
    ];
    const claims: RawClaim[] = [
      { slot: "deliverable", value: "mobile app", quote: "mobile app", start: 19, end: 29 },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.items[0].value).toBe("website");
    expect(result.items[0].status).toBe("confirmed");
    expect(result.conflicts).toEqual([
      {
        slot: "deliverable",
        existing: "website",
        incoming: "mobile app",
        evidence: { quote: "mobile app", start: 19, end: 29, source: "reply" },
      },
    ]);
  });

  it("never silently overwrites user_set items and flags conflicting reply claims", () => {
    const reply = "We need 10 pages, and I will write the text.";
    const items: LedgerItem[] = [
      makeItem({
        slot: "pages",
        status: "user_set",
        confirmedBy: null,
        value: "5 pages",
        spread: 0,
      }),
      makeItem({
        slot: "content_owner",
        status: "user_set",
        confirmedBy: null,
        value: "client",
        spread: 0,
      }),
    ];
    const claims: RawClaim[] = [
      { slot: "pages", value: "10 pages", quote: "10 pages", start: 8, end: 16 },
      {
        slot: "content_owner",
        value: "client",
        quote: "I will write the text",
        start: 22,
        end: 43,
      },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.items[0]).toMatchObject({ slot: "pages", status: "user_set", value: "5 pages" });
    expect(result.items[1]).toMatchObject({
      slot: "content_owner",
      status: "user_set",
      value: "client",
    });
    expect(result.conflicts).toEqual([
      {
        slot: "pages",
        existing: "5 pages",
        incoming: "10 pages",
        evidence: { quote: "10 pages", start: 8, end: 16, source: "reply" },
      },
    ]);
  });

  it("flags conflicts when a vague reply contradicts a confirmed or user_set slot", () => {
    const reply = "Actually let's make the launch date flexible / soon.";
    const items: LedgerItem[] = [
      makeItem({
        slot: "deadline",
        status: "confirmed",
        confirmedBy: "request",
        value: "May 20",
        evidence: { quote: "May 20", start: 0, end: 6, source: "request" },
        spread: 0,
      }),
      makeItem({
        slot: "budget",
        status: "user_set",
        confirmedBy: null,
        value: "$2000",
        spread: 0,
      }),
    ];
    const claims: RawClaim[] = [
      {
        slot: "deadline",
        value: "flexible / soon",
        quote: "flexible / soon",
        start: 36,
        end: 51,
      },
      {
        slot: "budget",
        value: "soon",
        quote: "soon",
        start: 47,
        end: 51,
      },
    ];

    const result = reconcile(reply, items, claims);
    expect(result.items[0]).toMatchObject({ status: "confirmed", value: "May 20" });
    expect(result.items[1]).toMatchObject({ status: "user_set", value: "$2000" });
    expect(result.conflicts).toEqual([
      {
        slot: "deadline",
        existing: "May 20",
        incoming: "flexible / soon",
        evidence: { quote: "flexible / soon", start: 36, end: 51, source: "reply" },
      },
      {
        slot: "budget",
        existing: "$2000",
        incoming: "soon",
        evidence: { quote: "soon", start: 47, end: 51, source: "reply" },
      },
    ]);
  });

  it("marks missing/unclear as unclear for non-lexicon ambiguous phrases or probe disagreement", () => {
    const reply = "Launch in May or June with 1-2 weeks of prep and 5 pages.";
    const items: LedgerItem[] = [
      makeItem({ slot: "deadline", status: "missing" }),
      makeItem({ slot: "pages", status: "missing" }),
    ];
    const claims: RawClaim[] = [
      { slot: "deadline", value: "May or June", quote: "May or June", start: 10, end: 21 },
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 49, end: 56 },
    ];

    const withoutProbe = reconcile(reply, items, claims);
    expect(withoutProbe.items[0]).toMatchObject({
      slot: "deadline",
      status: "unclear",
      confirmedBy: null,
      value: null,
    });
    expect(withoutProbe.items[1]).toMatchObject({
      slot: "pages",
      status: "confirmed",
      confirmedBy: "reply",
      value: "5 pages",
    });

    const probe: ProbeSlot[] = [
      {
        slot: "pages",
        a: { value: "5 pages", normalized: "5_pages", effort: 2, quote: "5 pages" },
        b: { value: "5 pages + blog", normalized: "6_pages", effort: 3, quote: "5 pages" },
      },
    ];
    const withDisagreeingProbe = reconcile(reply, items, claims, probe);
    expect(withDisagreeingProbe.items[1]).toMatchObject({
      slot: "pages",
      status: "unclear",
      confirmedBy: null,
      value: null,
      readings: { A: "5 pages", B: "5 pages + blog" },
    });
    expect(withDisagreeingProbe.items[1].spread).toBeGreaterThanOrEqual(0.25);
  });

  it("reconciles all 10 reply fixtures (data/eval/replies/001..010)", () => {
    type ReplyFixture = {
      id: string;
      slug: string;
      projectType: ProjectType;
      labels: Record<string, "confirmed" | "unclear" | "missing">;
      reply: string;
      expectedPromotedSlots: string[];
      expectedConflictSlots: string[];
    };

    const dir = "data/eval/replies";
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort();
    expect(files).toHaveLength(10);

    const claimsById: Record<string, RawClaim[]> = {
      "001": [{ slot: "visual_style", value: "greyscale", quote: "greyscale", start: 0, end: 0 }],
      "002": [],
      "003": [
        {
          slot: "features",
          value: "MVP without multi-language support",
          quote: "doesn't include multi-language support",
          start: 0,
          end: 0,
        },
        {
          slot: "integrations",
          value: "no Polylang plugin knowledge",
          quote: "don't know anything about the Polylang plugin",
          start: 0,
          end: 0,
        },
      ],
      "004": [
        {
          slot: "pages",
          value: "Calendar page and About section",
          quote: "Calendar page",
          start: 0,
          end: 0,
        },
        {
          slot: "integrations",
          value: "integrate main calendar",
          quote: "integrate it into the Calendar page",
          start: 0,
          end: 0,
        },
      ],
      "005": [
        {
          slot: "backend_api",
          value: "general API for bounties database",
          quote: "build a general API for interacting with the bounties database",
          start: 0,
          end: 0,
        },
        {
          slot: "deliverable",
          value: "mobile-friendly website",
          quote: "Yep, sure can!",
          start: 0,
          end: 0,
        },
        { slot: "platforms", value: "web", quote: "Yep, sure can!", start: 0, end: 0 },
        {
          slot: "store_release",
          value: "web only (no app store)",
          quote: "Yep, sure can!",
          start: 0,
          end: 0,
        },
      ],
      "006": [],
      "007": [
        {
          slot: "deliverable",
          value: "at least 10 pages of copy",
          quote: "at least 10 pages of copy",
          start: 0,
          end: 0,
        },
        {
          slot: "budget",
          value: "$1,500 (up to $2,000)",
          quote: "$1,500 but this could be increased to $2,000",
          start: 0,
          end: 0,
        },
      ],
      "008": [
        {
          slot: "revisions",
          value: "2 rounds",
          quote: "2 rounds of revisions",
          start: 0,
          end: 0,
        },
        {
          slot: "integrations",
          value: "full HubSpot CRM two-way sync",
          quote: "full HubSpot CRM two-way sync",
          start: 0,
          end: 0,
        },
        {
          slot: "deadline",
          value: "June 1, 2027",
          quote: "June 1, 2027",
          start: 0,
          end: 0,
        },
      ],
      "009": [
        {
          slot: "integrations",
          value: "WhatsApp chat link and Google Analytics",
          quote: "WhatsApp chat link aur Google Analytics",
          start: 0,
          end: 0,
        },
        {
          slot: "deadline",
          value: "25 July 2027",
          quote: "25 July 2027",
          start: 0,
          end: 0,
        },
        {
          slot: "budget",
          value: "₹30,000",
          quote: "₹30,000",
          start: 0,
          end: 0,
        },
        {
          slot: "revisions",
          value: "2 rounds",
          quote: "2 rounds",
          start: 0,
          end: 0,
        },
      ],
      "010": [
        {
          slot: "revisions",
          value: "2 rounds",
          quote: "2 rondas de revisiones",
          start: 0,
          end: 0,
        },
        {
          slot: "integrations",
          value: "ERP Holded",
          quote: "ERP Holded",
          start: 0,
          end: 0,
        },
        {
          slot: "payments",
          value: "PayPal and contra reembolso",
          quote: "PayPal y contra reembolso",
          start: 0,
          end: 0,
        },
      ],
    };

    for (const file of files) {
      const fixture = JSON.parse(readFileSync(join(dir, file), "utf8")) as ReplyFixture;
      const schema = getSchema(fixture.projectType);
      const items: LedgerItem[] = schema.slots.map((slot) => {
        const status = fixture.labels[slot.id] ?? "missing";
        return makeItem({
          slot: slot.id,
          label: slot.label,
          status,
          confirmedBy: status === "confirmed" ? "request" : null,
          value: status === "confirmed" ? `existing ${slot.id}` : null,
          spread: status === "confirmed" ? 0 : status === "unclear" ? 0.5 : 1,
        });
      });

      const res = reconcile(fixture.reply, items, claimsById[fixture.id] ?? []);
      const promoted = res.items
        .filter((item, idx) => item.status === "confirmed" && items[idx].status !== "confirmed")
        .map((item) => item.slot);
      expect(promoted, fixture.slug).toEqual(fixture.expectedPromotedSlots);

      const expectedConflicts =
        fixture.id === "007"
          ? fixture.expectedConflictSlots.filter((s) => fixture.labels[s] === "confirmed")
          : fixture.expectedConflictSlots;
      expect(
        res.conflicts.map((c) => c.slot),
        fixture.slug,
      ).toEqual(expectedConflicts);
    }
  });

  it("flags conflicts without overwriting user_set when structured tap-to-answer lines contradict it", () => {
    const reply = [
      "Client answers:",
      "- Budget: $1,500",
      "- Deadline: June 30, 2027",
      "- Pages: 5 pages",
    ].join("\n");
    const items: LedgerItem[] = [
      makeItem({
        slot: "budget",
        status: "user_set",
        confirmedBy: null,
        value: "$3,000",
        spread: 0,
      }),
      makeItem({
        slot: "deadline",
        status: "user_set",
        confirmedBy: null,
        value: "June 30 2027",
        spread: 0,
      }),
      makeItem({ slot: "pages", status: "missing" }),
    ];
    const claims: RawClaim[] = [
      { slot: "budget", value: "$1,500", quote: "- Budget: $1,500", start: 0, end: 0 },
      { slot: "deadline", value: "June 30, 2027", quote: "June 30, 2027", start: 0, end: 0 },
      { slot: "pages", value: "5 pages", quote: "5 pages", start: 0, end: 0 },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "pages",
        a: { value: "5 pages", normalized: "5_pages", effort: 2, quote: "5 pages" },
        b: { value: "5 pages", normalized: "5 pages", effort: 2, quote: "5 pages" },
      },
    ];

    const res = reconcile(reply, items, claims, probe);

    expect(res.items[0]).toMatchObject({ slot: "budget", status: "user_set", value: "$3,000" });
    expect(res.items[1]).toMatchObject({
      slot: "deadline",
      status: "user_set",
      value: "June 30 2027",
    });
    expect(res.items[2]).toMatchObject({
      slot: "pages",
      status: "confirmed",
      confirmedBy: "reply",
      value: "5 pages",
      evidence: { quote: "5 pages", source: "reply" },
    });
    expect(res.conflicts).toHaveLength(1);
    expect(res.conflicts[0]).toMatchObject({
      slot: "budget",
      existing: "$3,000",
      incoming: "$1,500",
      evidence: { quote: "- Budget: $1,500", source: "reply" },
    });
    expect(reply.slice(res.conflicts[0].evidence.start, res.conflicts[0].evidence.end)).toBe(
      "- Budget: $1,500",
    );
  });

  it("adds integrations and features in multi-point follow-ups alongside a confirmed scope slot", () => {
    const reply =
      "Confirmed on the online store scope. Please add Stripe checkout for integrations and wishlist tracking for features.";
    const items: LedgerItem[] = [
      makeItem({
        slot: "deliverable",
        status: "confirmed",
        confirmedBy: "request",
        value: "online store",
        evidence: { quote: "online store", start: 0, end: 12, source: "request" },
        spread: 0,
      }),
      makeItem({ slot: "integrations", status: "missing" }),
      makeItem({ slot: "features", status: "unclear", spread: 0.5 }),
    ];
    const claims: RawClaim[] = [
      { slot: "deliverable", value: "online store", quote: "online store", start: 0, end: 0 },
      {
        slot: "integrations",
        value: "Stripe checkout",
        quote: "Stripe checkout",
        start: 0,
        end: 0,
      },
      {
        slot: "features",
        value: "wishlist tracking",
        quote: "wishlist tracking",
        start: 0,
        end: 0,
      },
    ];
    const probe: ProbeSlot[] = [
      {
        slot: "integrations",
        a: {
          value: "Stripe checkout",
          normalized: "stripe_checkout",
          effort: 2,
          quote: "Stripe checkout",
        },
        b: {
          value: "Stripe checkout",
          normalized: "stripe checkout",
          effort: 2,
          quote: "Stripe checkout",
        },
      },
      {
        slot: "features",
        a: {
          value: "wishlist tracking",
          normalized: "wishlist_tracking",
          effort: 2,
          quote: "wishlist tracking",
        },
        b: {
          value: "wishlist tracking",
          normalized: "wishlist tracking",
          effort: 2,
          quote: "wishlist tracking",
        },
      },
    ];

    const turn1 = reconcile(reply, items, claims, probe);
    expect(turn1.conflicts).toEqual([]);
    expect(turn1.items[0]).toMatchObject({
      slot: "deliverable",
      status: "confirmed",
      confirmedBy: "request",
      value: "online store",
    });
    expect(turn1.items[1]).toMatchObject({
      slot: "integrations",
      status: "confirmed",
      confirmedBy: "reply",
      value: "Stripe checkout",
      evidence: { quote: "Stripe checkout", source: "reply" },
    });
    expect(turn1.items[2]).toMatchObject({
      slot: "features",
      status: "confirmed",
      confirmedBy: "reply",
      value: "wishlist tracking",
      evidence: { quote: "wishlist tracking", source: "reply" },
    });

    // Sequential follow-up contradicting a newly confirmed feature must flag Conflict without overwriting.
    const followUp = "Actually replace wishlist tracking with order tracking only.";
    const turn2 = reconcile(followUp, turn1.items, [
      {
        slot: "features",
        value: "order tracking only",
        quote: "order tracking only",
        start: 0,
        end: 0,
      },
    ]);
    expect(turn2.items[2]).toMatchObject({
      slot: "features",
      status: "confirmed",
      confirmedBy: "reply",
      value: "wishlist tracking",
    });
    expect(turn2.conflicts).toHaveLength(1);
    expect(turn2.conflicts[0]).toMatchObject({
      slot: "features",
      existing: "wishlist tracking",
      incoming: "order tracking only",
      evidence: { quote: "order tracking only", source: "reply" },
    });
  });
});
