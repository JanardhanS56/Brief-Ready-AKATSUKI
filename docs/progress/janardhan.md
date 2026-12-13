# Progress: janardhan
Append only, newest at the bottom. Only janardhan writes here.
Entry template:

    ## YYYY-MM-DD HH:MM | branch
    - Done:
    - Commits: <hash> [level] summary
    - Next:
    - Blocked on:

## 2026-12-10 20:50 | janardhan/feat-verifier-labeler
- Done: Implemented `verifyQuote()` (whitespace/case normalisation, whole-word boundary check, D-1 offset recovery, closest repeated-quote selection) and `labelSlots()` (full PIPELINE.md Figure 5 flowchart, rejected claims logging, reader hint verification, D-2 spread floor/defaults, D-3 normalised agreement) with 19 new unit tests (`npm run check` and `npm run boundaries` pass).
- Commits: `d6b04b4` [critical] verify quotes with normalisation and D-1 offset recovery; `b3d65b8` [critical] implement deterministic slot labelling flowchart
- Next: P1.1 `segment()`, P1.2 `findVagueTerms()` / `parseEntities()`, P1.3 `classifyProject()`, P1.6 `maskPII()` / `unmaskResponse()`, P1.7 `/api/analyze`
- Blocked on: None (ready for PR review/merge; `labelSlots` uses `computeSpread` stub until sameer implements Stage 4)

## 2026-12-10 21:02 | janardhan/feat-stage0-2-nlp
- Done: Implemented Stage 0-2 deterministic NLP: `segment()` with exact `text.slice(start, end)` offsets (5 tests), `findVagueTerms()` + `parseEntities()` using `chrono-node` (6 tests), and `classifyProject()` keyword classifier with `other` fallback (4 tests). `npm run check` (46 tests) and `npm run boundaries` pass.
- Commits: `fee8173` [major] implement sentence segmentation with exact offsets; `1ddfe66` [major] implement vague-term matcher and chrono-node entity parser; `73e8d49` [major] implement keyword project-type classifier
- Next: P1.6 `maskPII()` / `unmaskResponse()` and P1.7 `/api/analyze` route orchestration
- Blocked on: None

## 2026-12-10 21:21 | janardhan/feat-privacy-analyze
- Done: Completed Phase 1 (`maskPII`/`unmaskResponse` for emails, URLs, phones, heuristic names D-7 with exact offset round-tripping in 4 tests; `/api/analyze` orchestrating Stages 0-7 with `Promise.all` LLM calls and `rules_only` fallback in 4 tests). `npm run check` (54 tests) and `npm run boundaries` pass.
- Commits: `30db40e` [critical] mask PII in browser and round-trip offsets on unmask; `3743a66` [major] orchestrate analyze pipeline with rules_only fallback
- Next: Phase 2 (`composeBrief()` refinement, full eval harness metrics + kappa, per-IP rate limiting)
- Blocked on: None (ready for PR review/merge; full LLM extraction/probe/questions await `sameer` stubs)

## 2026-12-10 21:37 | janardhan/feat-brief-composer
- Done: Implemented P2.1 `composeBrief()` checklist generation from settled deliverable/scope slots, `(Builder decision)` marking for `user_set` items, and `formatBriefMarkdown()` / `formatBriefPlain()` helpers (4 tests). `npm run check` (58 tests) and `npm run boundaries` pass.
- Commits: `f3d4ef5` [major] implement checklist generation and builder decision marking
- Next: P2.2 Eval harness (`eval/run.ts`), P2.3 per-IP rate limiting and safe error/input caps, P2.4 Vercel deploy
- Blocked on: None

## 2026-12-10 21:41 | janardhan/feat-eval-ratelimit
- Done: Implemented P2.2 eval harness (`eval/metrics.ts`, `eval/run.ts`, 4 tests for unsupported Confirmed rate, Missing-slot recall, Cohen's kappa, and GoldCase validation) and P2.3 per-IP sliding-window rate limiter (`20/min`, `429 Retry-After`), `MAX_BODY_BYTES` (`32 KiB`, `413`), and safe `500` errors on `/api/analyze` (5 new tests). `npm run check` (63 tests), `npm run eval`, and `npm run boundaries` pass.
- Commits: `f625daf` [major] implement evaluation metrics, kappa, and gold runner; `d9ae591` [critical] add per-IP rate limiting, payload cap, and safe error responses
- Next: P2.4 Vercel deploy (import repo + set `GROQ_API_KEY`/`GROQ_MODEL`), then Phase 3 `reconcile()` and `/api/reconcile`
- Blocked on: None

## 2026-12-10 21:58 | janardhan/feat-p2-p4-complete
- Done: Completed Phase 3 (`reconcile()` verifying reply claims against `reply` with `source="reply"`, promoting `missing`/`unclear` to `confirmed` or `unclear` on vague hints, preserving `user_set` and flagging conflicts; `/api/reconcile` route) and Phase 4 (`robustness.test.ts` for empty, 4000-char, non-English/emoji, prompt-injection defence, reference case, and PII highlight round-trip; `security.test.ts` verifying zero client key/server leaks and zero request/reply logging; per-IP rate limiting on `/api/reconcile`). `npm run check` (17 files / 83 tests), `npm run eval`, and `npm run boundaries` pass.
- Commits: `85c48f7` [critical] verify reply claims, promote slots, and preserve user_set; `e50c5d9` [major] implement /api/reconcile route with safe error handling; `ae2176b` [major] add empty, long, non-English, injection, and reference tests; `a4ca735` [critical] rate-limit /api/reconcile and verify zero key/log leaks
- Next: Merge `janardhan/feat-p2-p4-complete` PR (and close open PR #6 / PR #8), complete P2.4 Vercel deploy, and re-run `npm run eval` once `teja` adds gold set and `sameer` implements LLM stages
- Blocked on: None (ready for PR review/merge)

## 2026-12-11 16:57 | janardhan/docs-board-sync
- Done: Synced `main` with upstream (`a6c72f1`), completed P2.4 Vercel deployment (`https://brief-ready-akatsuki.vercel.app/`), regenerated `PROGRESS.md` via `npm run progress`, and updated `HANDOFF.md` and `docs/handoff/janardhan.md` to reflect merged Sameer/Nikhil/Teja work.
- Commits: `af9d592` [minor] record Vercel deploy and sync team progress/handoff
- Next: Complete P2.2 second independent annotation in `data/annotations/janardhan/`, then verify `npm run eval` in full mode against the 20 gold cases.
- Blocked on: None

## 2026-12-11 17:28 | janardhan/docs-board-sync
- Done: Added all 30 P2.2 second-annotator files in `data/annotations/janardhan/` (validated 0 missing/extra IDs, 0 schema/slot mismatches across all 7 project types), updated `HANDOFF.md` and `docs/handoff/janardhan.md`, and regenerated `PROGRESS.md`.
- Commits: pending commit on `janardhan/docs-board-sync`
- Next: Merge `janardhan/docs-board-sync` PR into `main` so `teja` can compute human–human `kappa`, and coordinate P4.1 full-mode `npm run eval` verification with `sameer`.
- Blocked on: None

## 2026-12-12 10:33 | janardhan/fix-segmenter-abbrev
- Done: Fixed `isAbbreviationOrListPrefix` in `src/server/pipeline/segmenter.ts` to strip leading opening brackets/quotes before checking `ABBREVIATIONS` (prevents mid-sentence splits on `(e.g.`, `[i.e.`, `"approx.`) and added a unit test in `segmenter.test.ts`.
- Commits: pending commit on `janardhan/fix-segmenter-abbrev`
- Next: Wire Teja's `data/eval/replies/` fixtures into `reconcile.test.ts` and coordinate full-mode `npm run eval` once `sameer` fixes the token cap bug.
- Blocked on: None

## 2026-12-13 19:18 | janardhan/fix-mask-token-collision
- Done: Fixed `src/lib/privacy/mask.ts` for Issue #28: added `MaskOptions` (`prefix`, `existingMap`) to `maskPII()` so reply tokens never collide with request tokens, preserved span offset restoration across shallow `PiiMap` copies (`[...map]`), and added `unmaskReconcileResponse(response, requestMap, replyMap)` (unmasking reply-derived fields with `replyMap` before `requestMap`); added 3 tests in `src/lib/privacy/mask.test.ts`, updated `docs/DATA_FLOW.md`, `docs/handoff/janardhan.md` (with a request to `nikhil` to wire `maskPII` options and `unmaskReconcileResponse` in `src/lib/client/api.ts`), and `PROGRESS.md`.
- Commits: `ad726a6` [critical] prevent PII token collisions and preserve spans across shallow copies; pending test + docs commits
- Next: Have `nikhil` wire the `src/lib/client/api.ts` side of Issue #28 and merge `janardhan/fix-mask-token-collision`.
- Blocked on: None (`nikhil` edit requested in `docs/handoff/janardhan.md`)
