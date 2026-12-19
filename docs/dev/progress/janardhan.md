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

## 2026-12-13 19:03 | janardhan/fix-analyze-allsettled

- Done: Resolved the `Promise.all` resilience and documentation side of Issue #27: extracted `runExtractAndProbe()` (`Promise.allSettled`) in `src/server/pipeline/llm-stages.ts`, wired it into `src/app/api/analyze/route.ts` and `eval/run.ts` so `extractClaims` survives a `runProbe` failure (marked `unclear` by `labelSlots`) while `extractClaims` failures fall back cleanly, added 4 unit tests across `llm-stages.test.ts` and `route.test.ts`, and updated `docs/SYSTEM_DESIGN.md`, `docs/DATA_FLOW.md`, `HANDOFF.md`, `docs/handoff/janardhan.md` (with a request to `sameer` for the fallback `GROQ_MODEL` in `src/server/llm/client.ts`), and `PROGRESS.md`.
- Commits: `eb70c54` [critical] survive runProbe failure via Promise.allSettled; `cf6ef56` [major] cover runProbe failure survival and rules_only fallback
- Next: Have `sameer` update the fallback `GROQ_MODEL` default in `src/server/llm/client.ts`, verify full-mode `npm run eval`, and wire `data/eval/replies/` fixtures into `reconcile.test.ts`.
- Blocked on: None (PR ready for Issue #27)

## 2026-12-13 19:31 | janardhan/fix-reconcile-ambiguity

- Done: Fixed Issue #30 in `src/server/pipeline/reconcile.ts` and `src/app/api/reconcile/route.ts`: settled (`confirmed`/`user_set`) items now flag conflicts on contradicting reply claims regardless of vagueness (carrying the vague quote in `Conflict.evidence`), `reconcile()` checks non-lexicon ambiguous phrases and optional `ProbeSlot[]` agreement before promoting `missing`/`unclear` slots to `confirmed`, and `/api/reconcile` runs `extractReplyClaims` + `runProbe` via `Promise.allSettled`; added 3 new unit tests across `reconcile.test.ts` and `src/app/api/reconcile/route.test.ts`, and updated `docs/DATA_FLOW.md`, `HANDOFF.md`, `docs/handoff/janardhan.md`, and `PROGRESS.md`.
- Commits: `463a04d` [major] flag vague settled conflicts and gate promotion with probe/ambiguity checks; `4d8fd30` [major] cover vague settled conflicts, ambiguous phrases, and probe disagreement; `a903ed1` [minor] document reply probe gating and sync progress
- Next: Open PR for Issue #30 and merge into `main`.
- Blocked on: None

## 2026-12-13 19:55 | janardhan/fix-eval-ratelimit

- Done: Fixed Issue #31 across `eval/run.ts`, `eval/metrics.ts`, `package.json`, `src/server/pipeline/rate-limit.ts`, and `/api/analyze` + `/api/reconcile`: added safe crash error logging (`formatSafeEvalError` logging error name/status/code without request text or secrets), added `npm run eval:full` (`--env-file-if-exists=.env.local`) plus a `rules_only` warning when `.env.local` exists locally, namespaced `checkRateLimit` per route (`analyze`, `reconcile`), and hardened `getClientIp()` to prefer `x-real-ip` and the rightmost non-private `x-forwarded-for` IP; added 3 unit tests in `eval/metrics.test.ts` and `src/server/pipeline/rate-limit.test.ts`, and updated `docs/EVALUATION.md`, `docs/SYSTEM_DESIGN.md`, `docs/handoff/janardhan.md`, and `PROGRESS.md`.
- Commits: fix(eval), fix(rate-limit), test(reliability), docs(reliability) on `janardhan/fix-eval-ratelimit`
- Next: Push `janardhan/fix-eval-ratelimit` and open PR for Issue #31.
- Blocked on: None

## 2026-12-13 20:26 | integration/lead-takeover-fixes

- Done: Lead takeover fixes committed one-per-fix: updated fallback `GROQ_MODEL` to `"openai/gpt-oss-120b"` (`9097f25`, Issue #27), wired `maskPII(..., { prefix: "REPLY", existingMap })` and `unmaskReconcileResponse` in `src/lib/client/api.ts` (`ff061d4`, Issue #28), added `briefDocToMarkdown` so `Copy brief (Markdown)` exports edited TipTap content (`0d4a833`), restored `requestPiiMap` on opt-in draft reload via `restoreDraftPiiMap` (`e264a8b`), and wired all 7 P3.1 reply fixtures (`data/eval/replies/001..007.json`) into `reconcile.test.ts` (`361f42f`). Attempted `npm run eval:full` with `.env.local` — cancelled after 3m when `eval case 001 crashed: Error status=400` and `eval case 002 crashed: Error` surfaced against `openai/gpt-oss-120b`.
- Commits: `9097f25` [critical], `ff061d4` [critical], `0d4a833` [minor], `e264a8b` [major], `361f42f` [major]
- Next: Open PR for `integration/lead-takeover-fixes`, diagnose `eval:full` `400`/timeout on `openai/gpt-oss-120b`, and complete human P2.4/P4.1 data collection.
- Blocked on: Live `eval:full` blocked by Groq `status=400`/timeout on `001`/`002`; live Chrome QA blocked until `chrome://inspect/#remote-debugging` is enabled.

## 2026-12-13 21:01 | integration/lead-takeover-fixes

- Done: Diagnosed the `eval:full` `400`/timeout blocker on `openai/gpt-oss-120b` (default `medium` reasoning burned >4096 tokens / >15s counting character offsets in `extractClaims`); set `reasoning_effort: "low"` for reasoning models and `25_000` ms timeout in `src/server/llm/client.ts` (`6` tests pass in `client.test.ts`), added an offset-estimation hint (`PROMPT_VERSION` `1.2.1`) in `src/server/llm/prompts.ts`, re-ran `npm run eval:full` cleanly across all `20` gold cases (`mode: "full"`, `cases: 20`, `crashes: 0`, `unsupportedConfirmedRate: 0`, `missingRecall: 0.864`, `kappa: 0.3279`), and recorded the measured results in `docs/report/README.md`, `docs/demo/README.md`, `HANDOFF.md`, `docs/handoff/janardhan.md`, and `PROGRESS.md`.
- Commits: `88aaa18` [critical] set reasoning_effort=low and 25s timeout for reasoning models; docs commit pending
- Next: Merge `integration/lead-takeover-fixes` PR and verify `https://brief-ready-akatsuki.vercel.app/` once Chrome remote debugging is active.
- Blocked on: Live Chrome QA blocked until `chrome://inspect/#remote-debugging` is enabled (P2.4/P4.1 human data dropped per user instruction).

## 2026-12-13 21:25 | integration/lead-takeover-fixes

- Done: Consolidated all internal teammate progress logs, handoffs, tasks (`team/`), workflow guides, research notes, usability sessions, and evaluation reports into `docs/dev/` (updating `scripts/*`, `ownership.json`, `AGENTS.md`, and internal links), added GitHub community standards files (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/*`, updated `.github/pull_request_template.md`), and rewrote `README.md` to present BriefReady as a ready-made product on GitHub.
- Commits: `8f99f9a` [minor] consolidate into `docs/dev/`; `41ef5f1` [minor] add community files; `README.md` + progress sync commits
- Next: Merge `integration/lead-takeover-fixes` PR into `main` for Vercel deployment.
- Blocked on: None

## 2026-12-13 22:10 | integration/lead-takeover-fixes

- Done: Recorded all `13` anonymized P2.4 freelancer/small-agency/student-team interviews (`I1`–`I13`, `13/13` positive on `5–7` MC questions, `12`–`40` stated unpaid rework hours across 9 numeric reports) in `docs/dev/research/p2.4-interviews.md`, `p2.4-summary.md`, and `docs/dev/research/README.md`; tuned `data/schemas/{website,ecommerce,landing_page,mobile_app}.json` (`integrations` and `platform` criticality/blocks + non-jargon options), expanded `data/lexicon/vague-terms.json` to `version: 3` (`54` terms), updated `compileQuestions()` to quote concise unclear client phrases (`I8`), and updated `formatQuestionsMessage()` with budget-protecting `friendly`/`formal` framing and `"Other / not sure yet"` escape-hatch options (`I1, I3, I4, I5`). Updated `docs/dev/report/README.md`, `README.md`, `docs/dev/HANDOFF.md`, `docs/dev/handoff/janardhan.md`, and regenerated `docs/Updated plan PDF for BriefReady.pdf`.
- Commits: `99031c3` [major] record P2.4 interviews; `c4c2527` [major] tune schemas & lexicon; `38d06c2` [minor] compiler quote + clipboard framing; docs/PDF sync commits
- Next: Push `integration/lead-takeover-fixes` and open/merge PR into `main`.
- Blocked on: P2.4 Google Form survey CSV (`30+`) and P4.1 usability sessions remain open `[AWAITING INPUT]`.

## 2026-12-13 22:18 | integration/lead-takeover-fixes

- Done: Recorded all `25` anonymized P2.4 5-minute survey responses (`R1`–`R25`: `11` solo freelancers, `8` small agencies `2–10`, `6` student dev teams; `50%–100%` vagueness with median `80%` across `22` numeric + `3/3` qualitative "always" responses) in `docs/dev/research/p2.4-survey-responses.csv`, `p2.4-summary.md`, and `docs/dev/research/README.md`; added explicit hosting/API-cost, revision-round, and acceptance-criteria options in `data/schemas/{website,landing_page}.json`, added `"like my competitor"` (`55` terms total) in `data/lexicon/vague-terms.json`, updated `docs/dev/report/README.md`, `README.md`, `docs/dev/HANDOFF.md`, `docs/dev/handoff/janardhan.md`, and regenerated `docs/Updated plan PDF for BriefReady.pdf`.
- Commits: `623a699` [major] record 25 P2.4 survey responses; `9e33b41` [minor] add hosting/revision/acceptance choices; docs/PDF sync commit
- Next: Push `integration/lead-takeover-fixes` and open/merge PR into `main`.
- Blocked on: P4.1 live usability sessions remain open `[AWAITING INPUT]`.

## 2026-12-17 19:08 | janardhan/feat-round3-phase1

- Done: Completed Round 3 Phase 1 deterministic pipeline & privacy hardening: added cautious French/Spanish/Hinglish keyword patterns in `src/server/pipeline/classifier.ts` (`classifier.test.ts`), refined canonical `normalizeValue()` in `src/server/pipeline/labeler.ts` (shared by `src/server/pipeline/reconcile.ts`) to unify NFKC/case, outer quotes/trailing punctuation, thousands commas, `.00`, dashes/underscores, and equivalent currency symbols/codes + currency `k`/`m` shorthand while holding `D-3` (`unsupportedConfirmedRate: 0`), fixed UTF-16 surrogate-pair offset indexing after emojis in `src/server/pipeline/verifier.ts` (`verifier.test.ts`), hardened international/spaced/bidi/WhatsApp phone, `wa.me/` URL, and hyphenated/accented Unicode name masking in `src/lib/privacy/mask.ts` (`mask.test.ts`), and updated `docs/DECISIONS.md` (`D-3`). Verified `npm run boundaries`, `npm run check` (`36` Vitest files / `158` tests, Prettier, Next build), `npm run eval`, and `npm run eval:full` (`20` cases, `0` crashes, `unsupportedConfirmedRate: 0`, `missingRecall: 0.904`, `kappa: 0.3357` vs baseline `0.3279`).
- Commits: `9abbaee` [major] multilingual classifier cues; `3438a99` [critical] canonicalize `normalizeValue` (`D-3`); `093e78b` [critical] fix UTF-16 offset indexing after emojis in `verifier.ts`; `95c9fff` [critical] harden international, WhatsApp, and Unicode name masking
- Next: Round 3 Phase 2 (`rate-limit.ts`, `reconcile.ts` multi-turn/tap-reply adversarial tests, and `eval/run.ts` timing/`--only` enhancements).
- Blocked on: None

## 2026-12-17 19:21 | janardhan/feat-round3-phase2

- Done: Completed Round 3 Phase 2: added optional Upstash Redis REST distributed rate-limit backing (`checkRateLimitAsync`) in `src/server/pipeline/rate-limit.ts` via native `fetch` (SHA-256 hashed IP keys, 1.5s timeout, silent `Map` fallback when env unset or unreachable, wired into `src/app/api/analyze/route.ts` and `src/app/api/reconcile/route.ts`, tested in `rate-limit.test.ts`), added structured tap-to-answer `user_set` conflict and multi-point follow-up `integrations`/`features` regression tests in `src/server/pipeline/reconcile.test.ts`, added `durationMs` timing summary and `--only <case-id>` filtering in `eval/run.ts` + `eval/metrics.ts` (`eval/metrics.test.ts`), and switched `vitest.config.ts` to `pool: "threads"` (`isolate: true`), cutting full `vitest run` duration from `69.72s` to `17.56s` with zero mock/cache leakage. Verified `npm run boundaries`, `npm run check` (`36` files / `163` tests, Prettier, Next build), `npm run eval` (`20` cases, `0` crashes, `unsupportedConfirmedRate: 0`, `durationMs: 380`), and `npm run eval -- --only 001` (`1` case, `durationMs: 251`).
- Commits: `3684d68` [major] optional Upstash Redis REST rate limiting; `1ad26be` [major] tap-to-answer and multi-point reconcile tests; `9e7307f` [minor] eval `durationMs` and `--only` filter; `0ce435f` [minor] Vitest `threads` pool with `isolate: true`
- Next: Round 3 Phase 3 (cross-team handoff/contract alignment, PR integration, and live Vercel audit).
- Blocked on: None

## 2026-12-19 18:18 | integration/round3-phase3

- Done: Completed Round 3 Phase 3 integration & verification: pulled `origin/main` (`1d06ec8`, confirming all Round 3 PRs `#44`–`#52` merged with zero open handoff requests for `janardhan`), added `429` TPM `Retry-After` backoff (`getRateLimitRetryMs`) and `--delay-ms` pacing to `eval/run.ts` + `eval/metrics.ts` (`eval/metrics.test.ts`), removed stray root file `2`, verified `npm run boundaries`, `npm run check` (`37` files / `206` tests, Prettier, Next build), `npm run e2e` (`2/2`), `npm run eval` (`rules_only`, `25` cases, `0` crashes, `unsupportedConfirmedRate: 0`), and `npm run eval:full` (`25` cases with `GROQ_MODEL=openai/gpt-oss-20b` and `--delay-ms 15000`: `0` crashes, `unsupportedConfirmedRate: 0`, `missingRecall: 0.6918`, `kappa: 0.2993`, `durationMs: 821806` — documenting `openai/gpt-oss-120b`'s `10 RPD` org limit on cases `007`–`025`), regenerated `docs/dev/PROGRESS.md`, updated `docs/dev/HANDOFF.md` + `docs/dev/handoff/janardhan.md`, and smoke-tested `https://brief-ready-akatsuki.vercel.app/` in Chrome DevTools (confirming PII masking on analyze/reconcile, Builder edit/revert, Friendly/Formal question copy, and `375x812` mobile stacking; noting live `rules_only` fallback, `/favicon.ico` `404`, and absence of Scope Baseline diff / Print PDF / `#q=` Tap-to-Answer UI).
- Commits: `eaa7d66` [minor] remove stray root file `2`; `b6d4952` [major] add 429 Retry-After backoff and `--delay-ms` pacing to eval harness; `ae928d5` [minor] docs sync
- Next: Push `integration/round3-phase3` and open PR into `main`; coordinate Vercel `GROQ_MODEL` / `GROQ_API_KEY` refresh and `nikhil`/`sameer` follow-ups.
- Blocked on: Live Vercel `full` mode requires updating `GROQ_MODEL` / `GROQ_API_KEY` in Vercel project settings; Scope Baseline diff / Print PDF / `#q=` Tap-to-Answer UI were not implemented by `nikhil`.

## 2026-12-19 19:07 | integration/round3-phase3

- Done: Tested `localhost:3000` end-to-end in Chrome with NVIDIA NIM (`qwen/qwen4-35b-a3b`) and implemented backend/workspace fixes: added `NvidiaLLMClient` (`chat_template_kwargs: { enable_thinking: false }`, `60_000ms` timeout), `FallbackLLMClient` (Groq primary + NVIDIA fallback on `429`/failure, or `LLM_PROVIDER=nvidia`), `hasLLMConfig()`, and `resetLLMClient()` in `src/server/llm/client.ts` (`client.test.ts`); updated `buildProbePrompt` (`PROMPT_VERSION` `1.4.2`) for concise 1–5 word readings; wired `hasLLMConfig()` and removed unused `segment()`/`parseEntities()` calls in `src/app/api/analyze/route.ts`, `src/app/api/reconcile/route.ts`, and `eval/run.ts`; fixed prefixed+suffixed currency deduplication (`$1,200 USD` vs `usd_1200`) and empty-quote `rejected` noise in `src/server/pipeline/labeler.ts` (`labeler.test.ts`); prevented `...`-truncated prose options in `src/server/questions/compiler.ts` (`compiler.test.ts`); fixed `promotedCount` in `src/components/BriefWorkspace.tsx` to count only slots newly confirmed by the reply. Verified `npm run boundaries`, `npm run eval`, `npm run check` (`37` files / `211` tests, Prettier, Next build), `npm run e2e` (`2/2`), and `eval:full -- --only 001` & `021` with `LLM_PROVIDER=nvidia` (`0` crashes, `0%` unsupported Confirmed).
- Commits: `4afcc4f` [major] NvidiaLLMClient & FallbackLLMClient; `bcc0744` [major] hasLLMConfig, currency deduplication, empty-quote filter; `d89ab51` [minor] compiler options & reconcile confirmed count
- Next: Push `integration/round3-phase3` and merge PR into `main`; set `NVIDIA_API_KEY` (or refresh `GROQ_MODEL=openai/gpt-oss-20b`) on Vercel.
- Blocked on: None

## 2026-12-19 21:34 | integration/round3-phase3

- Done: Completed Option C deep benchmark & fixes: added `--report` confusion matrix / latency percentiles (`eval/metrics.ts`, `eval/run.ts`), `eval/reconcile-run.ts`, `src/server/pipeline/corpus-smoke.test.ts` (`52` corpus requests), `e2e/live-smoke.spec.ts`, and `@axe-core/playwright` WCAG AA assertions; measured `25`-case `eval:full -- --report` on `openai/gpt-oss-120b` (`GROQ_API_KEY_2`: `0` crashes, `0%` unsupported Confirmed, `87.67%` missingRecall, `κ = 0.3986`, `p50: 14.0s`) and `10`-fixture `eval:reconcile:full` (`promotionRecall: 0.0769` pre-fix -> `0.5385` post-fix, `conflictRecall: 0.25` -> `0.50`, `0` hallucinations on `gpt-oss-20b`); fixed `valueMatchesAgreedProbe` (`labeler.ts`, `reconcile.ts`), `PROMPT_VERSION` `1.4.5` (`prompts.ts`), `Use A`/`Use B` WCAG 2.5.3 `aria-label` (`LedgerPane.tsx`, clearing Axe serious violations), and added `src/app/favicon.ico` + `src/app/icon.svg`. Verified `npm run boundaries`, `npm run check` (`38` files / `214` tests, Prettier, Next build), and `npm run e2e` (`2/2` strict Axe E2E pass).
- Commits: `c84548b`, `7a2ffcb`, `985a947`, `9e42998`, `a621491`, `ae071f7`
- Next: Merge `integration/round3-phase3` PR into `main` and update Vercel `GROQ_API_KEY` (`GROQ_API_KEY_2`) / `NVIDIA_API_KEY`.
- Blocked on: None
