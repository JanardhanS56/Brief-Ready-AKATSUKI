# HANDOFF (lead-owned team state)
Per-member detail: `docs/handoff/<name>.md`. History: `docs/progress/<name>.md`, board: `PROGRESS.md`.

## Current phase
Phase 1 in progress (janardhan: Stages 0-2, verifier, and labeler merged; `maskPII`/`unmaskResponse` and `/api/analyze` next).

## What works today
- `npm run dev` serves a placeholder page.
- `POST /api/analyze` still returns the fixture `src/contracts/fixtures/bakery.json` until wired to the pipeline.
- Deterministic backend stages are implemented and tested: `segment`, `findVagueTerms`, `parseEntities`, `classifyProject`, `verifyQuote`, and `labelSlots`.
- LLM functions (`extractClaims`, `runProbe`, `computeSpread`, `reply-extractor`), `compileQuestions`, UI, and non-website schemas are still stubs/version 0.
- `composeBrief`, `userEdit`, `revert` have minimal versions.

## Stub owners
- janardhan: reconcile, mask (P1.6), `/api/analyze` wiring (P1.7)
- sameer: extractor, probe, computeSpread, reply-extractor, compiler
- nikhil: page.tsx and all UI
- teja: real slots for the version 0 schemas (landing_page, ecommerce, mobile_app, branding, content)

## Open team notes
- `sameer`: `labelSlots` now calls `computeSpread(a, b)` from `src/server/llm/probe.ts` with D-2 floor `0.25` for `unclear` and `1` for `missing` without effort readings.
- `teja`: CI passes with missing `data/eval/gold`; add gold JSON cases there when ready.
