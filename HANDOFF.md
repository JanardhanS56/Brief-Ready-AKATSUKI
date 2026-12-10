# HANDOFF (lead-owned team state)
Per-member detail: `docs/handoff/<name>.md`. History: `docs/progress/<name>.md`, board: `PROGRESS.md`.

## Current phase
Janardhan backend Phases 1-4 complete (pending PR merge on `janardhan/feat-p2-p4-complete` and P2.4 Vercel deploy); awaiting `sameer` (LLM/questions), `nikhil` (UI), and `teja` (schemas/corpus/gold).

## What works today
- `npm run dev` serves the placeholder page (`nikhil` owns UI).
- `POST /api/analyze` runs Stages 0-7 (`segment`, `findVagueTerms`, `parseEntities`, `classifyProject`, `Promise.all([extractClaims, runProbe])` with `rules_only` fallback, `labelSlots`, `compileQuestions`), per-IP rate limiting, `32 KiB` body cap, and safe errors.
- `POST /api/reconcile` runs `extractReplyClaims`, `reconcile` (`source="reply"`, preserves `user_set`, flags conflicts), and `compileQuestions` with per-IP rate limiting.
- `maskPII` / `unmaskResponse`, `composeBrief` (checklist + `(Builder decision)`), `userEdit`, `revert`, and `eval` harness metrics + Cohen's kappa are implemented and tested (83 tests passing).
- LLM functions (`extractClaims`, `runProbe`, `computeSpread`, `reply-extractor`), `compileQuestions`, UI, and non-website schemas remain stubs/version 0.

## Stub owners
- janardhan: none (Phases 1-4 code complete; P2.4 Vercel deploy pending)
- sameer: extractor, probe, computeSpread, reply-extractor, compiler
- nikhil: page.tsx and all UI
- teja: real slots for the version 0 schemas (landing_page, ecommerce, mobile_app, branding, content), corpus, gold set

## Open team notes
- `sameer`: `labelSlots` calls `computeSpread(a, b)` from `src/server/llm/probe.ts` with D-2 floor `0.25` for `unclear` and `1` for `missing` without effort readings.
- `teja`: CI passes with missing `data/eval/gold`; add gold JSON cases (`GoldCase` schema in `eval/metrics.ts`) when ready so `npm run eval` reports full metrics.
