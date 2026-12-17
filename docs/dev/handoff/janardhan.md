# Handoff: janardhan

Describes the current state. Rewrite as things change. Only janardhan writes here.

## Working now

Round 3 Phase 1 merged (`af1c7c7`) and Round 3 Phase 2 complete on `janardhan/feat-round3-phase2`: optional Upstash Redis REST backing (`checkRateLimitAsync`) with silent in-memory fallback in `rate-limit.ts` wired into `/api/analyze` & `/api/reconcile`, tap-to-answer & multi-point follow-up regression tests in `reconcile.test.ts`, `durationMs` + `--only <case-id>` in `eval/run.ts` (`eval/metrics.ts`), and `vitest.config.ts` `pool: "threads"` (`isolate: true`, `17.56s` vs `69.72s`). Verified `npm run boundaries`, `npm run check` (`36` files / `163` tests), `npm run eval` (`20` cases, `0` crashes, `unsupportedConfirmedRate: 0`, `durationMs: 380`), and `npm run eval -- --only 001`. Next: Round 3 Phase 3 (cross-team PR integration & live Vercel audit).

## Ready for others (function, file, how to call)

- `reconcile(reply, items, claims, probe?)` in `src/server/pipeline/reconcile.ts` — verifies claims against `reply` (`source="reply"`), flags conflicts on `confirmed`/`user_set` items even when the reply quote is vague, checks non-lexicon ambiguous phrases and optional `runProbe` readings before promoting `missing`/`unclear` items to `confirmed`, and never overwrites `user_set`.
- `POST /api/reconcile` in `src/app/api/reconcile/route.ts` — rate-limited (`20 req/min` per IP), validates `ReconcileRequest`, runs `extractReplyClaims` and `runProbe` via `Promise.allSettled` (safe fallback when key missing or LLM fails), `reconcile`, and `compileQuestions`, returning `ReconcileResponse`.
- `composeBrief(items)`, `formatBriefMarkdown(brief)`, `formatBriefPlain(brief)` in `src/shared/composer/index.ts` — template-only brief with `"To be confirmed"` for unresolved items, `(Builder decision)` tags on `user_set` items, and checklist from settled deliverable/scope slots.
- `checkRateLimit(ip, opts)` / `checkRateLimitAsync(ip, opts)` / `getClientIp(req)` / `MAX_BODY_BYTES` in `src/server/pipeline/rate-limit.ts` — route-namespaced (`analyze`, `reconcile`) per-IP `20 req/min` limiter supporting optional Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` via `fetch` with SHA-256 hashed IP keys and silent in-memory fallback) and `x-real-ip` / rightmost non-private `x-forwarded-for`, plus `32 KiB` body cap enforced in `/api/analyze`.
- `eval/run.ts` + `eval/metrics.ts` — `npm run eval` computes unsupported Confirmed rate, Missing-slot recall, Cohen's kappa, and `durationMs` over `data/eval/gold/*.json` (supporting `--only <case-id>`, exiting cleanly when empty), logs safe error name/status/code on crashes (`formatSafeEvalError`), and warns when `.env.local` exists without `GROQ_API_KEY`; `npm run eval:full` loads `.env.local` via `--env-file-if-exists=.env.local`.
- `maskPII(text)` and `unmaskResponse(response, map)` / `unmaskReconcileResponse(...)` in `src/lib/privacy/mask.ts` — masks emails, URLs (including `wa.me/`), international/spaced/bidi phones, and greeting/sign-off names including accented/hyphenated Unicode names (D-7), restoring values and shifting `request`/`reply` evidence/`vagueHits` offsets back to original text.
- `runExtractAndProbe(text, schema)` in `src/server/pipeline/llm-stages.ts` — runs `extractClaims` and `runProbe` with `Promise.allSettled` so valid claims survive a `runProbe` failure (marked `unclear` by `labelSlots`), falling back to `rules_only` if `extractClaims` rejects.
- `POST /api/analyze` in `src/app/api/analyze/route.ts` — validates `AnalyzeRequest`, runs Stages 0-7 (`runExtractAndProbe` with `rules_only` fallback when `GROQ_API_KEY` is missing or `extractClaims` fails), returns validated `AnalyzeResponse`.
- `segment(text)` in `src/server/pipeline/segmenter.ts` — returns `Sentence[]` with exact `text.slice(start, end) === sentence.text`.
- `findVagueTerms(text, lexicon)` and `parseEntities(text)` in `src/server/pipeline/rules.ts` — whole-word multi-word vague hits and `chrono-node` dates + currencies/counts/numbers.
- `classifyProject(text)` in `src/server/pipeline/classifier.ts` — weighted keyword classifier (English + cautious FR/ES/Hinglish cues) returning `ProjectType` (fallback `"other"`).
- `verifyQuote(original, claim, source)` in `src/server/pipeline/verifier.ts` — returns `Evidence | null` using whitespace/case normalisation, UTF-16 code-unit offset mapping (safe across emojis/surrogate pairs), whole-word boundary enforcement, and D-1 offset recovery.
- `labelSlots(input)` in `src/server/pipeline/labeler.ts` — returns `{ items, rejected }` per `docs/PIPELINE.md` Figure 5; verifies `claim.value` matches agreed Reader A/B normalized readings (`normalizeValue`, shared with `reconcile.ts`, handling punctuation/thousands commas/dashes/underscores/currency equivalents per D-3) and prefers clean grounded claims over vague verified claims, calling `computeSpread(a, b)` with D-2 floor `0.25` for `unclear` and `1` for `missing` without effort readings.

## Requests (what I need from someone else)

| Date       | For    | Request                                                                                                                                                                                                                                                                        | Status                          |
| ---------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- |
| 2026-12-10 | sameer | Implement `computeSpread` per D-2 (`labelSlots` already calls it and enforces the 0.25 `unclear` floor and `1` `missing` default).                                                                                                                                             | Done (`014b4cf`)                |
| 2026-12-13 | sameer | Update fallback `GROQ_MODEL` in `src/server/llm/client.ts` from `"llama-3.3-70b-versatile"` (returns `404 model_not_found` when `GROQ_MODEL` env var is unset) to an enabled model such as `"openai/gpt-oss-120b"` (Issue #27; `maxTokens: 4096` already merged in `5fd0f2a`). | Done (`9097f25`, lead takeover) |

## Replies to requests addressed to me

- `teja` (`2026-12-11`): `PROGRESS.md` has been regenerated via `npm run progress`, `HANDOFF.md` updated, and all `30` P2.2 second-annotator files are committed in `data/annotations/janardhan/` (ready for `teja` to compute human–human `kappa` once merged).

## Known issues

- None blocking (`computeSpread` is implemented and merged; live Vercel app is up at `https://brief-ready-akatsuki.vercel.app/`).
