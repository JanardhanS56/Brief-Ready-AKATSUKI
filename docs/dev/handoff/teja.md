# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- **Phase 1–2 (`P1.1`–`P2.3` including `κ = 0.6180`), P2.4 scaffolds, P3.1 reply fixtures (`data/eval/replies/`), and `[AWAITING INPUT]` standardization** merged on `main` (`783a13b`).
- **On `teja/docs-session-scaffolds`:**
  - Added 7-row source-anchor & slot index table in [data/eval/replies/README.md](../../data/eval/replies/README.md).
  - Added per-session usability log template ([session-template.md](../user-testing/session-template.md)), individual session scaffolds ([sessions/session-P1.md](../user-testing/sessions/session-P1.md)..`session-P5.md`), and linked log table below line 24 in [docs/user-testing/README.md](../user-testing/README.md) (all `#L19-L24` anchors preserved).

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — distinct `friendly` / `formal` wording, loaded via `getSchema(projectType)` in `src/shared/data.ts`.
- `data/corpus/001-*.json` .. `052-*.json` — 52 PII-free real requests across all 7 `ProjectType` categories.
- `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) — loaded via `getLexicon()` in `src/shared/data.ts`.
- `data/annotations/teja/{001..052}.json` & `data/annotations/janardhan/{001..052}.json` — 30 paired annotations (`κ = 0.6180`).
- `data/eval/gold/001-*.json` .. `020-*.json` — 20 `GoldCase` files (15 real corpus + 5 edge cases) ready for `npm run eval`.
- `data/eval/replies/001-*.json` .. `007-*.json` — 7 real `GoldCase`-compatible reply reconciliation fixtures (`full`, `partial`, `conflicting`, `off_topic`) ready for `reconcile.test.ts` and `e2e/brief-flow.spec.ts`.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-11 | janardhan | Run `npm run progress` on `main` to refresh `PROGRESS.md`, and assign a second independent annotator (`janardhan`, `sameer`, or `nikhil`) for P2.2. | Done (`0e1492d`, `6a35ca3`) |
| 2026-12-11 | sameer | Re-run `npm run eval` with `GROQ_API_KEY` set against the 20 new `data/eval/gold/` cases and share measured `unsupportedConfirmedRate`, `missingRecall`, and `kappa`. | Blocked (bug below) |
| 2026-12-12 | sameer | **Bug report (`major`):** Running `runProbe` / `eval/run.ts` in full mode against `.env.local` (`GROQ_MODEL=openai/gpt-oss-120b`) fails with `400 json_validate_failed` (`max completion tokens reached before generating a valid document` at `DEFAULT_MAX_TOKENS = 1024` in `src/server/llm/client.ts`); fallback default `llama-3.3-70b-versatile` returns `404 model_not_found` on the project Groq key. Input: `016-edge-emptyish.json`; Expected: valid `ProbeSlot[]` JSON; Actual: `BadRequestError 400` / `NotFoundError 404`. Raise `maxTokens` for reasoning models (or switch default model to an enabled non-reasoning model supporting strict `json_schema`). | Open |
| 2026-12-12 | janardhan | Wire the 7 real P3.1 reply fixtures from `data/eval/replies/001..007.json` into `src/server/pipeline/reconcile.test.ts` (outside `teja`'s boundary; keep existing unit assertions). | Open |
| 2026-12-12 | nikhil | Wire `data/eval/replies/` fixtures into `e2e/brief-flow.spec.ts` alongside existing synthetic fixture coverage (outside `teja`'s boundary). | Open |

## Replies to requests addressed to me
- `janardhan` (`HANDOFF.md` & `docs/handoff/janardhan.md` P2.2 note): Measured human–human agreement between `data/annotations/teja/` and `data/annotations/janardhan/` (`30` requests, `399` slots): `298/399` (`74.69%`), `κ = 0.6180`, recorded in `docs/research/README.md`.

## Known issues
- `[AWAITING INPUT: full-mode npm run eval]` in `docs/report/README.md#L18` is blocked by `src/server/llm/client.ts` `DEFAULT_MAX_TOKENS = 1024` truncating `openai/gpt-oss-120b` during `runProbe` (`400 json_validate_failed`) and `llama-3.3-70b-versatile` returning `404 model_not_found` (bug filed above for `sameer`).
- P2.4 (`docs/research/p2.4-survey-responses.csv`, `p2.4-interviews.md`, `p2.4-summary.md`) and P4.1 (`docs/user-testing/README.md#L19-L24`) await real human survey, interview, and usability session inputs from teja.
