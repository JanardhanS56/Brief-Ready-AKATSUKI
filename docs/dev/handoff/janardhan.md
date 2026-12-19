# Handoff: janardhan

Describes the current state. Rewrite as things change. Only janardhan writes here.

## Working now

Round 3 Phases 1–2 are merged on `main` (`af1c7c7`, `e150dbd`), and Round 3 Phase 3 integration verification is complete on `integration/round3-phase3`:

- Added `429` TPM `Retry-After` handling (`getRateLimitRetryMs`, capped at `90s` so daily RPD caps fail fast) and `--delay-ms <ms>` pacing in `eval/run.ts` and `eval/metrics.ts` (`eval/metrics.test.ts`).
- Removed accidental root file `2` (`5833ded`).
- Verified all automated gates on `integration/round3-phase3`:
  - `npm run boundaries`: pass
  - `npm run check`: `tsc --noEmit`, `vitest run` (`38` files / `214` tests including `52`-request corpus stress suite), `prettier --check`, `next build`
  - `npm run e2e`: `2/2` Playwright + `@axe-core/playwright` WCAG 2.1 AA tests pass (`0` critical/serious violations)
  - `npm run eval` (`rules_only`, `25` cases): `0` crashes, `unsupportedConfirmedRate: 0`, `missingRecall: 1`, `kappa: 0`
  - `npm run eval:full -- --report` (`25` cases, `GROQ_API_KEY_2`, `openai/gpt-oss-120b`, `--delay-ms 15000`): `0` crashes, `unsupportedConfirmedRate: 0`, `missingRecall: 0.8767`, `kappa: 0.3986`, `p50: 14026ms`, `p95: 21439ms`
  - `npm run eval:reconcile:full` (`10` reply fixtures, `GROQ_API_KEY_2`, `gpt-oss-20b`, post-fix): `0` crashes, `hallucinatedPromotions: 0`, `promotionRecall: 0.5385` (up from `0.0769`), `conflictRecall: 0.50` (up from `0.25`)
- Added `NvidiaLLMClient` (`chat_template_kwargs: { enable_thinking: false }`, `60s` timeout) + `FallbackLLMClient` + `hasLLMConfig()` in `src/server/llm/client.ts` (Groq primary with NVIDIA fallback), `valueMatchesAgreedProbe` + currency deduplication + empty-quote filtering in `labeler.ts`/`reconcile.ts`, short-prompt + contradiction guidance (`PROMPT_VERSION` `1.4.5`), `Use A`/`Use B` WCAG 2.5.3 fix in `LedgerPane.tsx`, form `id`/`name` attributes, and `src/app/favicon.ico` + `src/app/icon.svg`.
- Smoke-tested `https://brief-ready-akatsuki.vercel.app/` end-to-end in Chrome DevTools:
  - Confirmed PII masking on `POST /api/analyze` (`[NAME_1]`, `[EMAIL_1]`, `[PHONE_1]`) and `POST /api/reconcile` (`[REPLY_EMAIL_1]`), Builder decision edit + revert, Friendly/Formal question switching + clipboard copy, and clean `375x812` mobile stacking.
  - Observed live `/api/analyze` returning `mode: "rules_only"`, `GET /favicon.ico` returning `404`, and absence of Round 3 Scope Baseline diff, Print/PDF export, and `#q=` Tap-to-Answer UI (Nikhil shipped the Glacier Mint redesign in `#47`–`#48`).

## Ready for others (function, file, how to call)

- `reconcile(reply, items, claims, probe?)` in `src/server/pipeline/reconcile.ts` — verifies claims against `reply` (`source="reply"`), flags conflicts on `confirmed`/`user_set` items even when the reply quote is vague, checks non-lexicon ambiguous phrases and optional `runProbe` readings before promoting `missing`/`unclear` items to `confirmed`, and never overwrites `user_set`.
- `POST /api/reconcile` in `src/app/api/reconcile/route.ts` — rate-limited (`20 req/min` per IP), validates `ReconcileRequest`, runs `extractReplyClaims` and `runProbe` via `Promise.allSettled`, `reconcile`, and `compileQuestions`, returning `ReconcileResponse`.
- `composeBrief(items)`, `formatBriefMarkdown(brief)`, `formatBriefPlain(brief)` in `src/shared/composer/index.ts` — template-only brief with `"To be confirmed"` for unresolved items, `(Builder decision)` tags on `user_set` items, and checklist from settled deliverable/scope slots.
- `checkRateLimit(ip, opts)` / `checkRateLimitAsync(ip, opts)` / `getClientIp(req)` / `MAX_BODY_BYTES` in `src/server/pipeline/rate-limit.ts` — route-namespaced (`analyze`, `reconcile`) per-IP `20 req/min` limiter supporting optional Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` via `fetch` with SHA-256 hashed IP keys and silent in-memory fallback) and `x-real-ip` / rightmost non-private `x-forwarded-for`, plus `32 KiB` body cap in `/api/analyze`.
- `eval/run.ts` + `eval/metrics.ts` — `npm run eval` computes unsupported Confirmed rate, Missing-slot recall, Cohen's kappa, and `durationMs` over `data/eval/gold/*.json` (supporting `--only <case-id>`, `--delay-ms <ms>`, and `429` TPM `Retry-After` backoff via `getRateLimitRetryMs`).
- `maskPII(text)` and `unmaskResponse(response, map)` / `unmaskReconcileResponse(...)` in `src/lib/privacy/mask.ts` — masks emails, URLs (including `wa.me/`), international/spaced/bidi phones, and greeting/sign-off names including accented/hyphenated Unicode names (`D-7`), restoring values and shifting offsets back to original text.
- `runExtractAndProbe(text, schema)` in `src/server/pipeline/llm-stages.ts` — runs `extractClaims` and `runProbe` with `Promise.allSettled`.
- `POST /api/analyze` in `src/app/api/analyze/route.ts` — validates `AnalyzeRequest`, runs Stages 0–7 with `rules_only` fallback, returns validated `AnalyzeResponse`.
- `segment`, `findVagueTerms`, `parseEntities`, `classifyProject`, `verifyQuote`, `labelSlots` in `src/server/pipeline/`.

## Requests (what I need from someone else)

| Date       | For    | Request                                                                                                                                                                                                       | Status |
| ---------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 2026-12-19 | sameer | Evaluate switching `DEFAULT_GROQ_MODEL` in `src/server/llm/client.ts` (or Vercel `GROQ_MODEL` env) from `openai/gpt-oss-120b` (`10 RPD` cap on project org) to `openai/gpt-oss-20b` (`100 RPD` / `8k TPM`).   | Open   |
| 2026-12-19 | nikhil | Add `favicon.ico` to eliminate the live `404`, wire `data/eval/replies/` into `e2e/brief-flow.spec.ts`, and confirm whether Scope Baseline diff / Print PDF / `#q=` Tap-to-Answer UI remain in Round 3 scope. | Open   |

## Replies to requests addressed to me

- `teja` (`2026-12-19`): Round 3 reply fixtures `008..010` are wired and passing in `src/server/pipeline/reconcile.test.ts` (`10/10` fixtures).

## Known issues

- Live Vercel deployment (`https://brief-ready-akatsuki.vercel.app/`) currently falls back to `mode: "rules_only"` on `/api/analyze` until Vercel `GROQ_API_KEY` is updated to `GROQ_API_KEY_2` (and optional `NVIDIA_API_KEY` fallback is set) + `integration/round3-phase3` is merged.
- Round 3 Scope Baseline diff, Print/PDF export, and `#q=` Tap-to-Answer UI remain unimplemented (`nikhil` shipped the Glacier Mint redesign instead), and manual TipTap edits are not yet persisted in `localStorage`.
