# HANDOFF (lead-owned team state)
Per-member detail: `docs/handoff/<name>.md`. History: `docs/progress/<name>.md`, board: `PROGRESS.md`.

## Current phase
Code for all 4 engineering phases (`janardhan`, `sameer`, `nikhil`) and `teja` P1–P2.3 is merged on `main`, with live deployment at `https://brief-ready-akatsuki.vercel.app/` (P2.4). Remaining: P2.2 second-annotator pass (`janardhan`), P4.1 full-mode `npm run eval` + prompt tuning (`sameer`), and P2.4/P3.1/P4.1–P4.2 research, usability sessions, and final report (`teja`).

## What works today
- Live app deployed at `https://brief-ready-akatsuki.vercel.app/` and `npm run dev` serves the full three-pane workspace (`BriefWorkspace` with TipTap provenance editor, Builder edits/revert, friendly/formal copy, opt-in localStorage drafts, reply reconciliation, a11y, and loading/error/`rules_only` states).
- `POST /api/analyze` runs Stages 0-7 (`segment`, `findVagueTerms`, `parseEntities`, `classifyProject`, `Promise.all([extractClaims, runProbe])` with Groq `json_schema` + `rules_only` fallback, `labelSlots`, `compileQuestions`), per-IP rate limiting, `32 KiB` body cap, and safe errors.
- `POST /api/reconcile` runs `extractReplyClaims`, `reconcile` (`source="reply"`, preserves `user_set`, flags conflicts), and `compileQuestions` with per-IP rate limiting.
- `maskPII` / `unmaskResponse`, `composeBrief` (checklist + `(Builder decision)`), `userEdit`, `revert`, and `eval` harness metrics + Cohen's kappa are implemented and tested (`npm run check` passes 35 test files / 129 tests; `npm run eval` runs 20 gold cases in `data/eval/gold/`).
- All 7 schemas (`version: 1`, distinct `friendly`/`formal` questions), `52` anonymized corpus requests, `46`-term vague lexicon, `30` `teja` annotations, and `20` gold eval cases are merged on `main`.

## Stub owners
- janardhan: none (Phases 1-4 + P2.4 Vercel deploy complete; taking P2.2 Annotator 2 pass)
- sameer: none (Phases 1-3 + P4.2 merged; P4.1 full-mode `npm run eval` + prompt tuning pending against new gold set)
- nikhil: none (Phases 1-4 merged)
- teja: P2.2 kappa (awaiting Annotator 2), P2.4 survey/interviews, P3.1 reply test cases (`6` leads collected), P4.1 usability sessions, P4.2 demo/report/README

## Open team notes
- `sameer`: `data/eval/gold/` now has 20 cases merged (`6440b6a`); run `npm run eval` with `GROQ_API_KEY` set and record before/after metrics + any prompt tuning for P4.1.
- `janardhan` / `teja`: `janardhan` is completing the 30-request second independent annotation into `data/annotations/janardhan/` for P2.2 human–human Cohen's `kappa`.
