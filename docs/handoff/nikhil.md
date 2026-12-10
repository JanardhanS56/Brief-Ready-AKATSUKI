# Handoff: nikhil
Describes the current state. Rewrite as things change. Only nikhil writes here.

## Working now
All Nikhil frontend Phases 1–4 (`P1.1`–`P4.3`) are complete on `nikhil/feat-phase4-reliability` and merged with `Tejareddy-123-la/Brief-Ready-AKATSUKI` (`main`), verified with `npm run check`, `npm run boundaries`, and `npm run e2e` (2 Playwright E2E tests passing). Ready for PR review & merge.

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
- None blocking; Playwright E2E tests mock `/api/analyze` and `/api/reconcile` with `bakery.json` and reconciliation fixtures for deterministic CI runs. Live Groq LLM stages from `sameer` are now merged on `main`.
