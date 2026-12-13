# HANDOFF (lead-owned team state)
Per-member detail: `docs/handoff/<name>.md`. History: `docs/progress/<name>.md`, board: `PROGRESS.md`.

## Current phase
Code for all 4 engineering phases (`janardhan`, `sameer`, `nikhil`), P2.4 Vercel deploy (`https://brief-ready-akatsuki.vercel.app/`), `teja` P1–P2.3 + P3.1 reply fixtures + P4.1 session scaffolds, `janardhan` P2.2 second-annotator pass (`data/annotations/janardhan/`), and lead-takeover fixes (`GROQ_MODEL` default `openai/gpt-oss-120b`, collision-free `reconcileRequest` masking, TipTap Markdown export sync, opt-in draft PII map restore, and 7 P3.1 reply fixture tests on `integration/lead-takeover-fixes`) are complete. Remaining: diagnose `eval:full` `status=400` / timeout crashes on `openai/gpt-oss-120b` (`eval case 001` / `002`) + record P4.1 full-mode metrics, and P2.4 / P4.1–P4.2 research, usability sessions, and final report (`teja`).

## What works today
- Live app deployed at `https://brief-ready-akatsuki.vercel.app/` and `npm run dev` serves the full three-pane workspace (`BriefWorkspace` with TipTap provenance editor, Builder edits/revert, friendly/formal copy, opt-in localStorage drafts, reply reconciliation, a11y, and loading/error/`rules_only` states).
- `POST /api/analyze` runs Stages 0-7 (`segment`, `findVagueTerms`, `parseEntities`, `classifyProject`, `runExtractAndProbe` via `Promise.allSettled([extractClaims, runProbe])` with Groq `json_schema`, probe-failure survival as `unclear`, and `rules_only` fallback on extraction failure/missing key, `labelSlots`, `compileQuestions`), per-IP rate limiting, `32 KiB` body cap, and safe errors.
- `POST /api/reconcile` runs `extractReplyClaims` + `runProbe` (`Promise.allSettled`), `reconcile` (`source="reply"`, preserves `user_set`, flags conflicts even on vague reply contradictions, checks non-lexicon ambiguity and probe agreement before promoting), and `compileQuestions` with per-IP rate limiting.
- `maskPII` / `unmaskResponse`, `composeBrief` (checklist + `(Builder decision)`), `userEdit`, `revert`, and `eval` harness metrics + Cohen's kappa are implemented and tested (`npm run check` passes 35 test files / 129 tests; `npm run eval` runs 20 gold cases in `data/eval/gold/`).
- All 7 schemas (`version: 1`, distinct `friendly`/`formal` questions), `52` anonymized corpus requests, `46`-term vague lexicon, `30` `teja` annotations, and `20` gold eval cases are merged on `main`.

## Stub owners
- janardhan: none (Phases 1-4, P2.4 Vercel deploy, and P2.2 Annotator 2 pass complete)
- sameer: none (Phases 1-3 + P4.2 merged; P4.1 full-mode `npm run eval` + prompt tuning pending against new gold set)
- nikhil: none (Phases 1-4 merged)
- teja: P2.2 kappa (ready once `janardhan` annotations merge), P2.4 survey/interviews, P3.1 reply test cases (`6` leads collected), P4.1 usability sessions, P4.2 demo/report/README

## Open team notes
- `sameer`: `data/eval/gold/` now has 20 cases merged (`6440b6a`); run `npm run eval` with `GROQ_API_KEY` set and record before/after metrics + any prompt tuning for P4.1.
- `teja`: All 30 second-annotator files are in `data/annotations/janardhan/` on `janardhan/docs-board-sync` for P2.2 human–human Cohen's `kappa`.
