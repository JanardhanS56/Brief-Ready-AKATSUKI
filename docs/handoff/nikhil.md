# Handoff: nikhil
Describes the current state. Rewrite as things change. Only nikhil writes here.

## Working now
Phase 2 (`P2.1`–`P2.4`) complete on `nikhil/feat-phase2-full-flow` (stacked on `nikhil/feat-phase1-core-ui`), ready for Phase 3 (`P3.1` client-reply reconciliation) or PR review.

## Ready for others (function, file, how to call)
- `analyzeRequest(text, projectType?)` in `src/lib/client/api.ts` — masks PII (`maskPII`), posts to `/api/analyze`, validates `AnalyzeResponse`, and runs `unmaskResponse`.
- `buildHighlightSegments(text, items, vagueHits)` in `src/lib/client/highlights.ts` — splits source text at evidence and vague-hit boundaries without dropping or duplicating overlapping spans.
- `buildBriefDocument(items)` & `ProvenanceMark` in `src/lib/client/tiptap-provenance.ts` — builds TipTap `JSONContent` from `composeBrief(items)` with per-slot provenance marks.
- `applyBuilderEdit` / `revertBuilderEdit` in `src/lib/client/ledger-state.ts` — wraps shared `userEdit` / `revert` transitions with pre-edit history snapshots.
- `formatQuestionsMessage` & `copyTextToClipboard` in `src/lib/client/clipboard.ts` — formats friendly/formal question messages and copies safely.
- `loadDraft` / `saveDraft` / `clearDraft` / `readDraftOptIn` / `writeDraftOptIn` in `src/lib/client/draft-storage.ts` — opt-in `localStorage` draft persistence wrapped in `try/catch`.
- `BriefWorkspace` in `src/components/BriefWorkspace.tsx` (rendered by `src/app/page.tsx`) — complete Phase 1–2 three-pane UI (`RequestInput`, `HighlightedRequest`, `LedgerPane`, `BriefEditorPane`, `BriefHeader`).

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|

## Replies to requests addressed to me

## Known issues
- Server LLM stages (`extractClaims`, `runProbe`, `computeSpread`, `compileQuestions`) remain stubs in `sameer`'s area, so live `/api/analyze` calls return `items` as `missing` with `vagueHits` populated until those stages land (UI verified against both live `/api/analyze` and `src/contracts/fixtures/bakery.json`).
