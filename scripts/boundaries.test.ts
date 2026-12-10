import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { isAllowed, ownership } from "./lib.mjs";

const config = ownership();
const members = Object.keys(config.members);

describe("ownership", () => {
  it("never gives two members the same path", () => {
    const paths = members.flatMap((m) => config.members[m].paths as string[]);
    for (const a of paths) {
      const overlaps = paths.filter((b) => b === a || (a.endsWith("/") && b.startsWith(a)));
      expect(overlaps, a).toEqual([a]);
    }
  });

  it("blocks a member from another member's file", () => {
    expect(isAllowed("src/components/Ledger.tsx", "sameer", config)).toBe(false);
    expect(isAllowed("src/server/llm/probe.ts", "sameer", config)).toBe(true);
  });
});
