import { describe, expect, it } from "vitest";
import fixture from "@/contracts/fixtures/bakery.json";
import type { AnalyzeResponse } from "@/contracts";
import {
  clearDraft,
  DRAFT_OPT_IN_KEY,
  DRAFT_STORAGE_KEY,
  loadDraft,
  readDraftOptIn,
  restoreDraftPiiMap,
  saveDraft,
  type StorageLike,
  writeDraftOptIn,
} from "./draft-storage";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe("draft-storage", () => {
  it("defaults to opt-out and only persists/loads when opted in", () => {
    const store = createMemoryStorage();
    expect(readDraftOptIn(store)).toBe(false);

    const draft = {
      text: fixture.text,
      projectType: "" as const,
      analyzedText: fixture.text,
      analysis: fixture.response as AnalyzeResponse,
      ledgerHistory: {},
      dismissedQuestionIds: ["q6"],
    };

    expect(saveDraft(draft, store)).toBe(true);
    expect(loadDraft(store)).toBeNull();

    expect(writeDraftOptIn(true, store)).toBe(true);
    expect(readDraftOptIn(store)).toBe(true);
    expect(loadDraft(store)).toEqual(draft);

    expect(clearDraft(store)).toBe(true);
    expect(loadDraft(store)).toBeNull();

    saveDraft(draft, store);
    writeDraftOptIn(false, store);
    expect(store.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(store.getItem(DRAFT_OPT_IN_KEY)).toBeNull();
  });

  it("survives corrupt JSON and throwing Storage errors gracefully", () => {
    const store = createMemoryStorage();
    store.setItem(DRAFT_OPT_IN_KEY, "true");
    store.setItem(DRAFT_STORAGE_KEY, "{not-valid-json");
    expect(loadDraft(store)).toBeNull();

    const throwingStore: StorageLike = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };

    expect(readDraftOptIn(throwingStore)).toBe(false);
    expect(writeDraftOptIn(true, throwingStore)).toBe(false);
    expect(loadDraft(throwingStore)).toBeNull();
    expect(
      saveDraft(
        {
          text: "hello",
          projectType: "",
          analyzedText: "",
          analysis: null,
          ledgerHistory: {},
          dismissedQuestionIds: [],
        },
        throwingStore,
      ),
    ).toBe(false);
    expect(clearDraft(throwingStore)).toBe(false);
  });

  it("rebuilds request PiiMap from stored analyzedText on draft restore", () => {
    const map = restoreDraftPiiMap("Hi Priya, email priya@bakery.com about the site.");
    expect(map).toEqual([
      { token: "[NAME_1]", original: "Priya" },
      { token: "[EMAIL_1]", original: "priya@bakery.com" },
    ]);
    expect(restoreDraftPiiMap("")).toEqual([]);
  });
});
