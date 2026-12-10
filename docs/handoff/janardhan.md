# Handoff: janardhan
Describes the current state. Rewrite as things change. Only janardhan writes here.

## Working now
Janardhan backend & reliability tasks (Phases 1-4) complete on `janardhan/feat-p2-p4-complete` (except manual Vercel deploy P2.4 and re-running `eval` once `sameer` + `teja` land LLM stages and gold cases).

## Ready for others (function, file, how to call)
- `reconcile(reply, items, claims)` in `src/server/pipeline/reconcile.ts` — verifies claims against `reply` (`source="reply"`), promotes `missing`/`unclear` items, flags conflicts without overwriting `user_set` or `confirmed`.
- `POST /api/reconcile` in `src/app/api/reconcile/route.ts` — rate-limited (`20 req/min` per IP), validates `ReconcileRequest`, runs `extractReplyClaims` (safe fallback when key missing or LLM fails), `reconcile`, and `compileQuestions`, returning `ReconcileResponse`.
- `composeBrief(items)`, `formatBriefMarkdown(brief)`, `formatBriefPlain(brief)` in `src/shared/composer/index.ts` — template-only brief with `"To be confirmed"` for unresolved items, `(Builder decision)` tags on `user_set` items, and checklist from settled deliverable/scope slots.
- `checkRateLimit(ip, opts)` / `getClientIp(req)` / `MAX_BODY_BYTES` in `src/server/pipeline/rate-limit.ts` — per-IP `20 req/min` sliding window and `32 KiB` body cap enforced in `/api/analyze`.
- `eval/run.ts` + `eval/metrics.ts` — `npm run eval` computes unsupported Confirmed rate, Missing-slot recall, and Cohen's kappa over `data/eval/gold/*.json` (exits cleanly when empty).
- `maskPII(text)` and `unmaskResponse(response, map)` in `src/lib/privacy/mask.ts` — masks emails, URLs, phones, and greeting/sign-off names (D-7), restoring values and shifting `request` evidence/`vagueHits` offsets back to original text.
- `POST /api/analyze` in `src/app/api/analyze/route.ts` — validates `AnalyzeRequest`, runs Stages 0-7 (`Promise.all([extractClaims, runProbe])` with `rules_only` fallback when `GROQ_API_KEY` is missing or LLM fails), returns validated `AnalyzeResponse`.
- `segment(text)` in `src/server/pipeline/segmenter.ts` — returns `Sentence[]` with exact `text.slice(start, end) === sentence.text`.
- `findVagueTerms(text, lexicon)` and `parseEntities(text)` in `src/server/pipeline/rules.ts` — whole-word multi-word vague hits and `chrono-node` dates + currencies/counts/numbers.
- `classifyProject(text)` in `src/server/pipeline/classifier.ts` — weighted keyword classifier returning `ProjectType` (fallback `"other"`).
- `verifyQuote(original, claim, source)` in `src/server/pipeline/verifier.ts` — returns `Evidence | null` using whitespace/case normalisation, whole-word boundary enforcement, and D-1 offset recovery.
- `labelSlots(input)` in `src/server/pipeline/labeler.ts` — returns `{ items, rejected }` per `docs/PIPELINE.md` Figure 5; calls `computeSpread(a, b)` from `src/server/llm/probe.ts` with D-2 floor `0.25` for `unclear` and `1` for `missing` without effort readings.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-10 | sameer | Implement `computeSpread` per D-2 (`labelSlots` already calls it and enforces the 0.25 `unclear` floor and `1` `missing` default). | Open |

## Replies to requests addressed to me

## Known issues
- `computeSpread` in `src/server/llm/probe.ts` is still a stub returning `0`, so `unclear` spread currently clamps at `0.25` in real calls until sameer implements Stage 4.
