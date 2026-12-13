# System design

## API
| Route | Request | Response | Errors |
|---|---|---|---|
| POST /api/analyze | AnalyzeRequest | AnalyzeResponse | 400 invalid, 429 rate limit, 500 |
| POST /api/reconcile | ReconcileRequest | ReconcileResponse | same (Phase 3) |
Error body: `{ "error": string }`. Never echo request text in errors.

## Modes
- full: `extractClaims` succeeded (if `runProbe` fails, extracted claims survive and missing probe data marks them `unclear`).
- rules_only: `extractClaims` failed or no key. Vague terms, Missing slots, template questions. Nothing Confirmed.
- fixture: scaffold only. Remove once the route is wired.

## Limits and failure
- Input cap: 4000 characters (`MAX_INPUT_CHARS`).
- Rate limit per IP, namespaced per route (`analyze`, `reconcile`), preferring `x-real-ip` and rightmost non-private `x-forwarded-for`. In-memory on serverless is per instance (best effort; swap for an external store such as Upstash Redis if strict cross-instance enforcement is needed).
- LLM: timeout, bounded retry on 400/429, then rules_only.
- Extraction and probe run in parallel via `Promise.allSettled` (`runExtractAndProbe`): a `runProbe` failure keeps `extractClaims` output as `unclear`, while an `extractClaims` failure falls back to `rules_only`.
- Groq structured outputs do not stream, so show stage or loading state (docs/DECISIONS.md D-4).

## Security and privacy (plan section 11)
- Emails, phones, URLs, names masked in the browser; restored on return.
- Key only in server env (`GROQ_API_KEY`). Set Groq data controls so prompts are not retained.
- Every model response validated with Zod.
- Prompt injection: request is delimited data; labels come from the verifier.
- No server storage or logs of request text. Drafts: opt-in localStorage.

## Accessibility
Text and icon status, keyboard navigation, WCAG AA, screen-reader labels on highlights.
