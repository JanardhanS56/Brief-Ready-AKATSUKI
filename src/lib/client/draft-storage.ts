import { z } from "zod";
import { AnalyzeResponse, LedgerItem, type PiiMap, ProjectType } from "@/contracts";
import { maskPII } from "@/lib/privacy/mask";
import type { LedgerHistory } from "./ledger-state";

export const DRAFT_STORAGE_KEY = "briefready.draft.v1";
export const DRAFT_OPT_IN_KEY = "briefready.draftOptIn.v1";

const StoredDraftSchema = z.object({
  text: z.string(),
  projectType: ProjectType.or(z.literal("")),
  analyzedText: z.string(),
  analysis: AnalyzeResponse.nullable(),
  ledgerHistory: z.record(z.string(), LedgerItem),
  dismissedQuestionIds: z.array(z.string()),
});

export type StoredDraft = z.infer<typeof StoredDraftSchema>;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function readDraftOptIn(storage?: StorageLike): boolean {
  try {
    const store = resolveStorage(storage);
    return store?.getItem(DRAFT_OPT_IN_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeDraftOptIn(enabled: boolean, storage?: StorageLike): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    if (enabled) {
      store.setItem(DRAFT_OPT_IN_KEY, "true");
    } else {
      store.removeItem(DRAFT_OPT_IN_KEY);
      store.removeItem(DRAFT_STORAGE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

export function loadDraft(storage?: StorageLike): StoredDraft | null {
  try {
    const store = resolveStorage(storage);
    if (!store) return null;
    if (store.getItem(DRAFT_OPT_IN_KEY) !== "true") return null;

    const raw = store.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = StoredDraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: StoredDraft, storage?: StorageLike): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    store.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(storage?: StorageLike): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    store.removeItem(DRAFT_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function restoreDraftPiiMap(analyzedText: string): PiiMap {
  return analyzedText ? maskPII(analyzedText).map : [];
}

export function toStoredDraft(params: {
  text: string;
  projectType: ProjectType | "";
  analyzedText: string;
  analysis: AnalyzeResponse | null;
  ledgerHistory: LedgerHistory;
  dismissedQuestionIds: string[];
}): StoredDraft {
  return params;
}
