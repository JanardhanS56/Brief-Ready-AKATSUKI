# Handoff: nikhil
Describes the current state. Rewrite as things change. Only nikhil writes here.

## Working now
Phase 3 (`P3.1` client-reply reconciliation) complete on `nikhil/feat-phase3-reconciliation` (stacked on `nikhil/feat-phase2-full-flow`), ready for Phase 4 (`P4.1`–`P4.3` reliability & Playwright E2E) or PR review.

## Ready for others (function, file, how to call)
- `analyzeRequest(text, projectType?)` & `reconcileRequest(reply, projectType, items, requestPiiMap)` in `src/lib/client/api.ts` — masks PII (`maskPII`), posts to `/api/analyze` or `/api/reconcile`, validates contracts, and restores tokens and offsets locally.
- `buildHighlightSegments(text, items, vagueHits)` in `src/lib/client/highlights.ts` — splits source text at evidence and vague-hit boundaries without dropping or duplicating overlapping spans.
- `buildBriefDocument(items)` & `ProvenanceMark` in `src/lib/client/tiptap-provenance.ts` — builds TipTap `JSONContent` from `composeBrief(items)` with per-slot provenance marks.
- `applyBuilderEdit` / `revertBuilderEdit` / `acceptConflictReply` / `keepConflictExisting` in `src/lib/client/ledger-state.ts` — wraps shared `userEdit` / `revert` transitions and reconciliation conflict choices.
- `formatQuestionsMessage` & `copyTextToClipboard` in `src/lib/client/clipboard.ts` — formats friendly/formal question messages and copies safely.
- `loadDraft` / `saveDraft` / `clearDraft` / `readDraftOptIn` / `writeDraftOptIn` in `src/lib/client/draft-storage.ts` — opt-in `localStorage` draft persistence wrapped in `try/catch`.
- `BriefWorkspace` in `src/components/BriefWorkspace.tsx` (rendered by `src/app/page.tsx`) — complete Phase 1–3 three-pane UI (`RequestInput`, `HighlightedRequest`, `LedgerPane`, `BriefEditorPane`, `ReplyReconcilePane`, `BriefHeader`).

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|

## Replies to requests addressed to me

## Known issues
- Server LLM stages (`extractClaims`, `runProbe`, `computeSpread`, `compileQuestions`) remain stubs in `sameer`'s area, so live `/api/analyze` calls return `items` as `missing` with `vagueHits` populated until those stages land (UI verified against both live `/api/analyze` and `src/contracts/fixtures/bakery.json`).
