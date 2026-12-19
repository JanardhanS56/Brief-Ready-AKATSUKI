# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- **Round 3 Phase 1 (`teja/feat-round3-phase1`):**
  - Expanded [data/lexicon/vague-terms.json](../../../data/lexicon/vague-terms.json) to `version: 4` (`82` terms, adding Hinglish, French/Spanish, and conversational scope/budget/time minimizers while keeping concrete nouns/units and existing `rules.test.ts` / `labeler.test.ts` assertions clean).
  - Added `5` multilingual & code-mixed `GoldCase` fixtures in `data/eval/gold/021..025` (`021-edge-hinglish-website.json`, `022-edge-hinglish-ecommerce.json`, `023-edge-spanish-website.json`, `024-edge-hinglish-mobile-vague.json`, `025-edge-hindi-devanagari-landing.json`), bringing `data/eval/gold/` to `25` cases.
  - Added `3` Round 3 reply reconciliation fixtures in `data/eval/replies/008..010` (`008-scope-creep-crm-deadline.json`, `009-hinglish-tap-reply.json`, `010-spanish-scope-addition-conflict.json`) and updated [data/eval/replies/README.md](../../../data/eval/replies/README.md).
  - Extended [data/validate.test.ts](../../../data/validate.test.ts) to verify `data/lexicon/vague-terms.json` (`version >= 4`, uniqueness, concrete-unit safety), all `data/eval/gold/*.json` cases, and all `data/eval/replies/*.json` fixtures against `@/contracts` slot IDs and PII rules.
- **Prior Rounds (1–2) merged on `main`:** `7` `version: 1` schemas, `52` corpus requests, `30`-request two-annotator study (`κ = 0.6180`), `13` P2.4 interviews & `25` survey responses, `20` gold cases, `7` P3.1 reply fixtures, and `P4.1` session scaffolds.

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — distinct `friendly` / `formal` wording, loaded via `getSchema(projectType)` in `src/shared/data.ts`.
- `data/corpus/001-*.json` .. `052-*.json` — 52 PII-free real requests across all 7 `ProjectType` categories.
- `data/lexicon/vague-terms.json` (`version: 4`, 82 terms) — loaded via `getLexicon()` in `src/shared/data.ts`.
- `data/annotations/teja/{001..052}.json` & `data/annotations/janardhan/{001..052}.json` — 30 paired annotations (`κ = 0.6180`).
- `data/eval/gold/001-*.json` .. `025-*.json` — 25 `GoldCase` files (15 real corpus + 10 edge cases including Hinglish, Spanish, and Devanagari Hindi+English) ready for `npm run eval` / `npm run eval:full`.
- `data/eval/replies/001-*.json` .. `010-*.json` — 10 `GoldCase`-compatible reply reconciliation fixtures (`001..007` real P3.1 pairs + `008..010` Round 3 scope-creep, Hinglish tap-reply, and Spanish conflict fixtures).

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-11 | janardhan | Run `npm run progress` on `main` to refresh `PROGRESS.md`, and assign a second independent annotator (`janardhan`, `sameer`, or `nikhil`) for P2.2. | Done (`0e1492d`, `6a35ca3`) |
| 2026-12-11 | sameer | Re-run `npm run eval` with `GROQ_API_KEY` set against the 20 new `data/eval/gold/` cases and share measured `unsupportedConfirmedRate`, `missingRecall`, and `kappa`. | Blocked (bug below) |
| 2026-12-12 | sameer | **Bug report (`major`):** Running `runProbe` / `eval/run.ts` in full mode against `.env.local` (`GROQ_MODEL=openai/gpt-oss-120b`) fails with `400 json_validate_failed` (`max completion tokens reached before generating a valid document` at `DEFAULT_MAX_TOKENS = 1024` in `src/server/llm/client.ts`); fallback default `llama-3.3-70b-versatile` returns `404 model_not_found` on the project Groq key. Input: `016-edge-emptyish.json`; Expected: valid `ProbeSlot[]` JSON; Actual: `BadRequestError 400` / `NotFoundError 404`. Raise `maxTokens` for reasoning models (or switch default model to an enabled non-reasoning model supporting strict `json_schema`). | Open |
| 2026-12-12 | janardhan | Wire the 7 real P3.1 reply fixtures from `data/eval/replies/001..007.json` into `src/server/pipeline/reconcile.test.ts` (outside `teja`'s boundary; keep existing unit assertions). | Done (`361f42f`) |
| 2026-12-12 | nikhil | Wire `data/eval/replies/` fixtures into `e2e/brief-flow.spec.ts` alongside existing synthetic fixture coverage (outside `teja`'s boundary). | Open |
| 2026-12-19 | sameer | Round 3 Phase 1 ready: `data/eval/gold/021..025` (Hinglish, Spanish, Devanagari Hindi+English) and `data/lexicon/vague-terms.json` (`version: 4`, 82 terms) are ready for full-mode `npm run eval:full` benchmarking and multilingual prompt calibration; `data/eval/replies/008..010` are also ready for `extractReplyClaims` testing. | Open |
| 2026-12-19 | janardhan | Update `src/server/pipeline/reconcile.test.ts` (`expect(files).toHaveLength(7)` and `claimsById`) to cover Round 3 reply fixtures `data/eval/replies/008..010` (`008-scope-creep-crm-deadline.json`, `009-hinglish-tap-reply.json`, `010-spanish-scope-addition-conflict.json`), which are outside `teja`'s boundary. | Open |

## Replies to requests addressed to me
- `janardhan` (`HANDOFF.md` & `docs/handoff/janardhan.md` P2.2 note): Measured human–human agreement between `data/annotations/teja/` and `data/annotations/janardhan/` (`30` requests, `399` slots): `298/399` (`74.69%`), `κ = 0.6180`, recorded in `docs/research/README.md`.

## Known issues
- `[AWAITING INPUT: full-mode npm run eval]` in `docs/report/README.md#L18` is blocked by `src/server/llm/client.ts` `DEFAULT_MAX_TOKENS = 1024` truncating `openai/gpt-oss-120b` during `runProbe` (`400 json_validate_failed`) and `llama-3.3-70b-versatile` returning `404 model_not_found` (bug filed above for `sameer`).
- P2.4 (`docs/research/p2.4-survey-responses.csv`, `p2.4-interviews.md`, `p2.4-summary.md`) and P4.1 (`docs/user-testing/README.md#L19-L24`) await real human survey, interview, and usability session inputs from teja.
