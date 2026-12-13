# Handoff: janardhan
Describes the current state. Rewrite as things change. Only janardhan writes here.

## Working now
Janardhan backend, reliability, P2.4 Vercel deployment (`https://brief-ready-akatsuki.vercel.app/`), and P2.2 second-annotator labels (`30` files in `data/annotations/janardhan/`) are complete. Remaining janardhan item: merge PR to `main` and verify full-mode `npm run eval` once `sameer` completes P4.1 prompt evaluation/tuning.

## Ready for others (function, file, how to call)
- `reconcile(reply, items, claims)` in `src/server/pipeline/reconcile.ts` — verifies claims against `reply` (`source="reply"`), promotes `missing`/`unclear` items, flags conflicts without overwriting `user_set` or `confirmed`.
- `POST /api/reconcile` in `src/app/api/reconcile/route.ts` — rate-limited (`20 req/min` per IP), validates `ReconcileRequest`, runs `extractReplyClaims` (safe fallback when key missing or LLM fails), `reconcile`, and `compileQuestions`, returning `ReconcileResponse`.
- `composeBrief(items)`, `formatBriefMarkdown(brief)`, `formatBriefPlain(brief)` in `src/shared/composer/index.ts` — template-only brief with `"To be confirmed"` for unresolved items, `(Builder decision)` tags on `user_set` items, and checklist from settled deliverable/scope slots.
- `checkRateLimit(ip, opts)` / `getClientIp(req)` / `MAX_BODY_BYTES` in `src/server/pipeline/rate-limit.ts` — per-IP `20 req/min` sliding window and `32 KiB` body cap enforced in `/api/analyze`.
- `eval/run.ts` + `eval/metrics.ts` — `npm run eval` computes unsupported Confirmed rate, Missing-slot recall, and Cohen's kappa over `data/eval/gold/*.json` (exits cleanly when empty).
- `maskPII(text, options?)`, `unmaskResponse(response, map)`, and `unmaskReconcileResponse(response, requestMap, replyMap)` in `src/lib/privacy/mask.ts` — masks emails, URLs, phones, and greeting/sign-off names (D-7) with optional `prefix` / `existingMap` counter offsets to prevent request/reply token collisions, preserves offset spans across shallow map copies, and unmasks reply-derived fields with `replyMap` before `requestMap`.
- `POST /api/analyze` in `src/app/api/analyze/route.ts` — validates `AnalyzeRequest`, runs Stages 0-7 (`Promise.all([extractClaims, runProbe])` with `rules_only` fallback when `GROQ_API_KEY` is missing or LLM fails), returns validated `AnalyzeResponse`.
- `segment(text)` in `src/server/pipeline/segmenter.ts` — returns `Sentence[]` with exact `text.slice(start, end) === sentence.text`.
- `findVagueTerms(text, lexicon)` and `parseEntities(text)` in `src/server/pipeline/rules.ts` — whole-word multi-word vague hits and `chrono-node` dates + currencies/counts/numbers.
- `classifyProject(text)` in `src/server/pipeline/classifier.ts` — weighted keyword classifier returning `ProjectType` (fallback `"other"`).
- `verifyQuote(original, claim, source)` in `src/server/pipeline/verifier.ts` — returns `Evidence | null` using whitespace/case normalisation, whole-word boundary enforcement, and D-1 offset recovery.
- `labelSlots(input)` in `src/server/pipeline/labeler.ts` — returns `{ items, rejected }` per `docs/PIPELINE.md` Figure 5; calls `computeSpread(a, b)` from `src/server/llm/probe.ts` with D-2 floor `0.25` for `unclear` and `1` for `missing` without effort readings.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-10 | sameer | Implement `computeSpread` per D-2 (`labelSlots` already calls it and enforces the 0.25 `unclear` floor and `1` `missing` default). | Done (`014b4cf`) |
| 2026-12-13 | nikhil | Update `reconcileRequest` in `src/lib/client/api.ts` for Issue #28: call `maskPII(reply, { prefix: "REPLY", existingMap: requestPiiMap })` and `unmaskReconcileResponse(parsed.data, requestPiiMap, replyMap)` from `src/lib/privacy/mask.ts` so reply PII tokens cannot collide with request tokens. | Open |

## Replies to requests addressed to me
- `teja` (`2026-12-11`): `PROGRESS.md` has been regenerated via `npm run progress`, `HANDOFF.md` updated, and all `30` P2.2 second-annotator files are committed in `data/annotations/janardhan/` (ready for `teja` to compute human–human `kappa` once merged).

## Known issues
- None blocking (`computeSpread` is implemented and merged; live Vercel app is up at `https://brief-ready-akatsuki.vercel.app/`).
