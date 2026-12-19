# Progress: teja

Append only, newest at the bottom. Only teja writes here.
Entry template:

    ## YYYY-MM-DD HH:MM | branch
    - Done:
    - Commits: <hash> [level] summary
    - Next:
    - Blocked on:

## 2026-12-11 11:13 | teja/feat-schemas

- Done: P1.1 replaced version 0 placeholders with real version 1 `DecisionSchema` slots for `landing_page`, `ecommerce`, `mobile_app`, `branding`, and `content`; P1.2 reviewed and aligned `blocks` and `mergeGroup` across `website.json` and `other.json`. Validated via `data/validate.test.ts` and `npm run check`.
- Commits: `10dd579` [major] replace v0 placeholders with v1 slots for 5 project types; `6fdeb2f` [minor] align blocks and mergeGroup across website and other schemas
- Next: P1.3 & P1.4 (collect, scrub PII, and format 40–60 real consented client requests into `data/corpus/`, then extend `data/lexicon/vague-terms.json` from real corpus wording).
- Blocked on: Real client requests / public job posts from teja for `data/corpus/` (per rule: never invent research data).

## 2026-12-11 11:58 | teja/feat-corpus

- Done: P1.4 cleaned, deduplicated (53 -> 52), and formatted 52 PII-free public project requests across all 7 `ProjectType` categories (`website` 9, `landing_page` 8, `ecommerce` 8, `mobile_app` 8, `branding` 7, `content` 7, `other` 5); P1.3 extended `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) from real corpus wording; documented collection summary in `docs/research/README.md`.
- Commits: `802a990` [major] add 52 anonymized public project requests across all 7 types; `3b7e3de` [major] extend vague-terms lexicon from real corpus wording
- Next: Phase 2 (`P2.1` question wording refinement, `P2.2` two-annotator labeling of 30 requests, `P2.3` `data/eval/gold`, `P2.4` interviews & survey).
- Blocked on: None for Phase 1 (`teja/feat-schemas` merged; `teja/feat-corpus` PR ready for merge).

## 2026-12-11 12:24 | teja/feat-question-wording

- Done: P2.1 updated `website.json` and `other.json` so every slot across all 7 `data/schemas/*.json` files has distinct, jargon-free `friendly` (conversational) and `formal` (structured) question wording.
- Commits: `c8d31b0` [major] differentiate friendly and formal question wording across all schemas
- Next: P2.2 (30-request annotation in `data/annotations/teja/` + second independent annotator), P2.3 (`data/eval/gold/` including edge cases), and P2.4 (real interviews 8–10 and survey 30+).
- Blocked on: PR #13 (`teja/feat-corpus`) merge to `main` for `data/corpus/` baseline on `main`; second teammate annotator for P2.2; real user answers from teja for P2.4.

## 2026-12-11 12:54 | teja/feat-annotations-gold

- Done: P2.2 labeled 30 real corpus requests across all 7 project types in `data/annotations/teja/`; P2.3 created 20 `GoldCase` files in `data/eval/gold/` (15 real corpus cases + 5 edge cases: empty-ish, very long, non-English French, injection-style, already complete); verified `npm run eval` (`cases: 20`, `crashes: 0`, `unsupportedConfirmedRate: 0`, `missingRecall: 1` in `rules_only` mode).
- Commits: `05f8cb9` [major] add 30 independent teja slot annotations across all 7 types; `eaecf6c` [major] add 20 gold eval cases including 5 required edge cases
- Next: Second independent teammate annotation + human–human kappa for P2.2; collect real P2.4 interviews (8–10) and survey responses (30+); Phase 3 `P3.1` reply test cases (6 real pairs already collected in scratch).
- Blocked on: Teammate second annotator for P2.2; real interview/survey responses from teja for P2.4.

## 2026-12-11 13:10 | teja/docs-handoff

- Done: Prepared full resume documentation in `docs/research/README.md`, `docs/research/p2-survey-and-interview-guide.md`, `docs/research/p3-reply-leads.md` (preserving 6 real PII-scrubbed reply pairs), `docs/handoff/teja.md`, and `docs/progress/teja.md` so teammates and the next agent know the exact state and next steps.
- Commits: `345ff34` [minor] prepare handoff, progress, and resume guides for next agent
- Next: Teammate Annotator 2 pass (`data/annotations/<name>/`) -> compute human–human κ -> P2.4 real survey/interview cleanup -> P3.1 reply test cases -> P4.1/P4.2.
- Blocked on: Teammate second annotator for P2.2; real interview/survey responses from teja for P2.4.

## 2026-12-11 19:47 | teja/docs-p2-kappa

- Done: Computed P2.2 human–human Cohen's κ across all 30 paired requests (`399` slot pairs) between `data/annotations/teja/` and `data/annotations/janardhan/` using `cohensKappa` (`eval/metrics.ts`): `298/399` (`74.69%` agreement), `κ = 0.6180` (with only `1` `confirmed↔missing` disagreement); recorded full breakdown in `docs/research/README.md` and updated `docs/handoff/teja.md`.
- Commits: `fba6bfc` [minor] record P2.2 human-human Cohen's kappa (0.6180)
- Next: P2.4 real survey/interviews (once teja collects responses), P3.1 reply test cases, P4.1 usability sessions, P4.2 README/demo/report.
- Blocked on: Real interview/survey responses from teja (P2.4); full-mode `npm run eval` numbers from `sameer` (P4.1).

## 2026-12-12 08:53 | teja/docs-full-eval

- Done: Attempted full-mode `eval/run.ts` against `data/eval/gold/` to resolve `[PENDING FULL-MODE EVAL]`; diagnosed Groq `400 json_validate_failed` (`DEFAULT_MAX_TOKENS = 1024` truncating `openai/gpt-oss-120b` in `runProbe`) and `404 model_not_found` on default `llama-3.3-70b-versatile`; filed `major` bug report in `docs/handoff/teja.md` for `sameer` (`src/server/llm/client.ts`).
- Commits: `5a51eb8` [minor] file sameer bug report for full-mode eval token truncation
- Next: Once `sameer` fixes `maxTokens`/model in `src/server/llm/client.ts`, re-run full-mode `npm run eval` and fill `[PENDING]` placeholders in `docs/report/README.md`, `docs/user-testing/README.md`, and `docs/demo/README.md` as real P2.4/P4.1 data arrives.
- Blocked on: `sameer` fix in `src/server/llm/client.ts` for `[PENDING FULL-MODE EVAL]`; real human P2.4 & P4.1 data from teja for remaining `[PENDING]` fields.

## 2026-12-12 09:00 | teja/docs-full-eval

- Done: Created `[AWAITING INPUT]` P2.4 scaffolds (`docs/research/p2.4-survey-responses.csv`, `p2.4-interviews.md`, `p2.4-summary.md`); converted all 7 real reply pairs into `GoldCase`-compatible P3.1 fixtures (`data/eval/replies/001..007.json` + `README.md`); requested `reconcile.test.ts` (`janardhan`) and `e2e/brief-flow.spec.ts` (`nikhil`) wiring in `docs/handoff/teja.md` (outside `teja`'s boundary); replaced all `PENDING`/`INSERT` placeholders across `docs/{report,user-testing,demo}/README.md` with `[AWAITING INPUT: ...]` preserving line anchors.
- Commits: `502f066` [minor] standardize [AWAITING INPUT] markers and request reply test wiring
- Next: Teammates wire `data/eval/replies/` & fix `client.ts`; teja supplies real P2.4 & P4.1 data to replace `[AWAITING INPUT]` placeholders.
- Blocked on: `sameer` (`client.ts`), `janardhan` (`reconcile.test.ts`), `nikhil` (`e2e/brief-flow.spec.ts`), and real human P2.4/P4.1 inputs from teja.

## 2026-12-12 10:04 | teja/docs-session-scaffolds

- Done: Added 7-row index table to `data/eval/replies/README.md`; created P4.1 `docs/user-testing/session-template.md` and `docs/user-testing/sessions/session-P1.md`..`session-P5.md` (`[AWAITING INPUT]` scaffolds, preserving `#L19-L24` anchors in `docs/user-testing/README.md`).
- Commits: see branch `teja/docs-session-scaffolds`
- Next: Populate `sessions/session-P1..P5.md`, `docs/user-testing/README.md#L19-L24`, and P2.4 files once real human responses are collected; run full-mode `npm run eval` once `sameer` fixes `src/server/llm/client.ts`.
- Blocked on: `sameer` (`client.ts`), `janardhan` (`reconcile.test.ts`), `nikhil` (`e2e/brief-flow.spec.ts`), and real human P2.4/P4.1 inputs from teja.

## 2026-12-19 12:45 | teja/feat-round3-phase1

- Done: Round 3 Phase 1 dataset & lexicon expansion — added 5 multilingual/code-mixed `GoldCase` edge fixtures in `data/eval/gold/021..025` (Hinglish website, Hinglish e-commerce, Spanish website, Hinglish vague mobile app, Devanagari Hindi+English landing page), 3 Round 3 reply reconciliation fixtures in `data/eval/replies/008..010` (multi-turn CRM/deadline scope creep, Hinglish numbered tap-to-answer reply, Spanish ERP + payment conflict) with updated `data/eval/replies/README.md`, expanded `data/lexicon/vague-terms.json` (`version: 4`, 82 terms including Hinglish, French/Spanish, and conversational scope/budget/time minimizers), and extended `data/validate.test.ts` to validate gold/reply schemas, slot IDs, PII scrubbing, and concrete-unit lexicon safety. Verified `npm run boundaries`, `npx vitest run data/validate.test.ts src/server/pipeline/rules.test.ts src/server/pipeline/labeler.test.ts eval/metrics.test.ts` (4 files / 70 tests), and `npm run eval` (`cases: 25`, `crashes: 0`, `unsupportedConfirmedRate: 0`, `missingRecall: 1`).
- Commits: `711cbcd` [major] expand vague-terms to v4 with Hinglish and non-English terms; `8ab5a5e` [major] add 5 multilingual and code-mixed gold cases (021-025); `4776b27` [major] add Round 3 scope-creep and multilingual reply fixtures (008-010); `9189181` [minor] validate lexicon v4, gold cases, and reply fixtures
- Next: Round 3 Phase 2 (schema option completeness across `data/schemas/*.json`); notify `sameer` (benchmark `eval:full` against 25 gold cases + v4 lexicon) and `janardhan` (update `src/server/pipeline/reconcile.test.ts` to wire `data/eval/replies/008..010`).
- Blocked on: `janardhan` update to `src/server/pipeline/reconcile.test.ts` (currently asserts `expect(files).toHaveLength(7)` for `data/eval/replies/`).

## 2026-12-19 13:12 | teja/feat-round3-phase2

- Done: Round 3 Phase 2 tap-ready schema options — audited all 7 `data/schemas/*.json` files and populated closed, plain-English (`<= 6` words, `<= 60` chars) options across `budget` (`website`, `landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`, `other`), `acceptance` (`landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`, `other`), `design_reference` (`website`, `landing_page`, `ecommerce`, `mobile_app`, `branding`), `deliverable` (`website`), and `revisions` (`other`), while keeping truly open-ended slots (`purpose`, `visual_style`, `content` `design_reference`, `other` `deliverable`/`features`) as `[]`, preserving 100% distinct `friendly`/`formal` pairs, and keeping `website.json` `deadline.question.friendly` (`"When do you need the site live?"`) intact. Extended `data/validate.test.ts` to enforce distinct `friendly`/`formal` strings, non-empty `<= 60`-char options, and the E2E-locked `website.json` deadline question. Verified `npm run boundaries`, `npm run format:check`, and `npm test` (37 files / 205 tests).
- Commits: `6d5cc69` [major] add tap-ready options across all 7 decision schemas; `fa6e1fa` [minor] enforce distinct question tones and 60-char option cap
- Next: Round 3 Phase 3 (`P4.1` 5 live usability sessions + `P4.2` Round 3 report/demo/README updates once Round 3 code is live); notify `nikhil` that tap-ready schema options are complete across all 7 schemas.
- Blocked on: Live Round 3 deployment for final `P4.1` usability testing and measured `eval:full` before/after metrics from `sameer`.

## 2026-12-19 13:40 | teja/docs-round3-phase3

- Done: Round 3 Phase 3 documentation & demo alignment — preserved all unrun `P4.1` usability session scaffolds (`docs/dev/user-testing/README.md#L19-L24` and `sessions/session-P1.md`..`session-P5.md`) as `[AWAITING INPUT]` (zero fabricated data), updated `docs/dev/report/README.md`, `docs/dev/demo/README.md`, and `README.md` with verified Round 3 counts (`v4` `82`-term lexicon, `7` tap-ready schemas, `25` gold eval cases, `10` reply reconciliation fixtures, `37` Vitest files / `205` tests + `2` Playwright E2E specs, `25`-case `rules_only` eval `0%` unsupported Confirmed / `missingRecall: 1` / `0` crashes, Round 2 `20`-case `eval:full` baseline `0%` / `86.4%` / `κ = 0.3279`), updated `README.md` language coverage and Upstash Redis rate-limit limitations honestly, and aligned `docs/dev/demo/README.md` with the tabbed `Review` / `Client questions` / `Client reply` UI. Verified `npm run boundaries` and `npx prettier --check README.md docs/dev/report/README.md`.
- Commits: `ffad3f5` [minor] update Round 3 metrics in report and demo script; `713496a` [minor] update README with Round 3 metrics and current scope
- Next: Populate `sessions/session-P1..P5.md` and `docs/dev/user-testing/README.md#L19-L24` once real usability sessions are run, and plug in the `25`-case `npm run eval:full` result once `sameer` completes the clean full-mode run.
- Blocked on: Real `P4.1` participant sessions from teja; clean `25`-case `npm run eval:full` run from `sameer` (local run stalled mid-run after case `008` crashed).
