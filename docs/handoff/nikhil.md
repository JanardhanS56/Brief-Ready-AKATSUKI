# Handoff: nikhil
Describes the current state. Rewrite as things change. Only nikhil writes here.

## Working now
Phase 1 (`P1.1`–`P1.5`) complete on `nikhil/feat-phase1-core-ui`, ready for PR review and merge before Phase 2.

## Ready for others (function, file, how to call)
- `analyzeRequest(text, projectType?)` in `src/lib/client/api.ts` — masks PII (`maskPII`), posts to `/api/analyze`, validates `AnalyzeResponse`, and runs `unmaskResponse`.
- `buildHighlightSegments(text, items, vagueHits)` in `src/lib/client/highlights.ts` — splits source text at evidence and vague-hit boundaries without dropping or duplicating overlapping spans.
- `BriefWorkspace` in `src/components/BriefWorkspace.tsx` (rendered by `src/app/page.tsx`) — complete Phase 1 three-pane UI (`RequestInput`, `HighlightedRequest`, `LedgerPane`, `BriefPreviewPane`, `BriefHeader`).

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|

## Replies to requests addressed to me

## Known issues
- Server LLM stages (`extractClaims`, `runProbe`, `computeSpread`, `compileQuestions`) remain stubs in `sameer`'s area, so live `/api/analyze` calls return `items` as `missing` with `vagueHits` populated until those stages land (UI verified against both live `/api/analyze` and `src/contracts/fixtures/bakery.json`).
