# HANDOFF (lead-owned team state)

Per-member detail: `docs/dev/handoff/<name>.md`. History: `docs/dev/progress/<name>.md`, board: `docs/dev/PROGRESS.md`.

## Current phase

Code for all 4 engineering phases (`janardhan`, `sameer`, `nikhil`), P2.4 Vercel deploy (`https://brief-ready-akatsuki.vercel.app/`), `teja` P1–P2.3 + P3.1 reply fixtures + P4.1 session scaffolds, `janardhan` P2.2 second-annotator pass (`data/annotations/janardhan/`), lead-takeover fixes (`integration/lead-takeover-fixes`), P2.4 interview (`13`) & survey (`25`) synthesis + schema/lexicon/question tuning, and full-mode `npm run eval:full` (`20` cases, `0` crashes, `unsupportedConfirmedRate: 0`, `missingRecall: 0.864`, `kappa: 0.3279`) are complete. Remaining: P4.1 usability sessions (optional 5 more survey rows to hit `30+`) and live browser QA.

## What works today

- Live app deployed at `https://brief-ready-akatsuki.vercel.app/` and `npm run dev` serves the full three-pane workspace (`BriefWorkspace` with TipTap provenance editor, Builder edits/revert, friendly/formal copy, opt-in localStorage drafts, reply reconciliation, a11y, and loading/error/`rules_only` states).
- `POST /api/analyze` runs Stages 0-7 (`segment`, `findVagueTerms`, `parseEntities`, `classifyProject`, `runExtractAndProbe` via `Promise.allSettled([extractClaims, runProbe])` with Groq `json_schema`, probe-failure survival as `unclear`, and `rules_only` fallback on extraction failure/missing key, `labelSlots`, `compileQuestions`), per-IP rate limiting, `32 KiB` body cap, and safe errors.
- `POST /api/reconcile` runs `extractReplyClaims` + `runProbe` (`Promise.allSettled`), `reconcile` (`source="reply"`, preserves `user_set`, flags conflicts even on vague reply contradictions, checks non-lexicon ambiguity and probe agreement before promoting), and `compileQuestions` with per-IP rate limiting.
- `maskPII` / `unmaskResponse`, `composeBrief` (checklist + `(Builder decision)`), `userEdit`, `revert`, and `eval` harness metrics + Cohen's kappa are implemented and tested (`npm run check` passes 36 test files / 152 tests; `npm run eval` runs 20 gold cases in `data/eval/gold/`).
- All 7 schemas (`version: 1`, distinct `friendly`/`formal` questions, research-tuned `integrations`/`platform`/`hosting`/`acceptance` choices), `52` anonymized corpus requests, `55`-term vague lexicon (`version: 3`), `30` `teja`/`janardhan` annotations (`κ = 0.6180`), `13` P2.4 interviews, `25` P2.4 survey responses, and `20` gold eval cases are integrated.

## Stub owners

- janardhan: none (Phases 1-4, P2.4 Vercel deploy, and P2.2 Annotator 2 pass complete)
- sameer: none (Phases 1-3 + P4.2 merged; P4.1 full-mode `npm run eval` + prompt tuning pending against new gold set)
- nikhil: none (Phases 1-4 merged)
- teja: P2.2 kappa (ready once `janardhan` annotations merge), P2.4 survey/interviews, P3.1 reply test cases (`6` leads collected), P4.1 usability sessions, P4.2 demo/report/README

## Open team notes

- `sameer`: `data/eval/gold/` now has 20 cases merged (`6440b6a`); run `npm run eval` with `GROQ_API_KEY` set and record before/after metrics + any prompt tuning for P4.1.
- `teja`: All 30 second-annotator files are in `data/annotations/janardhan/` on `janardhan/docs-board-sync` for P2.2 human–human Cohen's `kappa`.
