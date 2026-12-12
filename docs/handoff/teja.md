# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- **Phase 2 P2.2 complete (`κ = 0.6180`) on `teja/docs-p2-kappa`:**
  - Merged on `main`: Phase 1 (`P1.1`–`P1.4`), Phase 2 `P2.1` (`friendly`/`formal` questions), `P2.2` (`teja` + `janardhan` independent 30-request annotations), and `P2.3` (`20` `GoldCase` files in `data/eval/gold/`).
  - Measured human–human agreement across `30` requests (`399` slot pairs) using `cohensKappa` in `eval/metrics.ts`: **`298 / 399` (`74.69%`), `κ = 0.6180`** (recorded in [docs/research/README.md](../research/README.md)).
- **Remaining items (human/public data + final docs):**
  1. **P2.4:** Teja collects real Google Form survey responses (`30+`) and 5-min interviews (`8–10`) via [p2-survey-and-interview-guide.md](../research/p2-survey-and-interview-guide.md), then we scrub PII and summarize measured results.
  2. **P3.1:** Collect ~`6–10` more real reply pairs (`full`, `conflicting`, `off_topic`) to combine with the `6` saved leads in [p3-reply-leads.md](../research/p3-reply-leads.md).
  3. **P4.1 & P4.2:** Run `5` usability sessions on `https://brief-ready-akatsuki.vercel.app/` (`docs/user-testing/`), then finalize `README.md`, `docs/demo/`, and `docs/report/` with measured numbers only.

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — distinct `friendly` / `formal` wording, loaded via `getSchema(projectType)` in `src/shared/data.ts`.
- `data/corpus/001-*.json` .. `052-*.json` — 52 PII-free real requests across all 7 `ProjectType` categories.
- `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) — loaded via `getLexicon()` in `src/shared/data.ts`.
- `data/annotations/teja/{001..052}.json` & `data/annotations/janardhan/{001..052}.json` — 30 paired annotations (`κ = 0.6180`).
- `data/eval/gold/001-*.json` .. `020-*.json` — 20 `GoldCase` files (15 real corpus + 5 edge cases) ready for `npm run eval` (`eval/run.ts` + CI).
- `docs/research/README.md`, `docs/research/p2-survey-and-interview-guide.md`, `docs/research/p3-reply-leads.md` — measured P2.2 kappa, P2.4 collection guide, and 6 collected P3.1 reply leads.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-11 | janardhan | Run `npm run progress` on `main` to refresh `PROGRESS.md`, and assign a second independent annotator (`janardhan`, `sameer`, or `nikhil`) for P2.2. | Done (`0e1492d`, `6a35ca3`) |
| 2026-12-11 | sameer | Re-run `npm run eval` with `GROQ_API_KEY` set against the 20 new `data/eval/gold/` cases and share measured `unsupportedConfirmedRate`, `missingRecall`, and `kappa`. | Blocked (bug below) |
| 2026-12-12 | sameer | **Bug report (`major`):** Running `runProbe` / `eval/run.ts` in full mode against `.env.local` (`GROQ_MODEL=openai/gpt-oss-120b`) fails with `400 json_validate_failed` (`max completion tokens reached before generating a valid document` at `DEFAULT_MAX_TOKENS = 1024` in `src/server/llm/client.ts`); fallback default `llama-3.3-70b-versatile` returns `404 model_not_found` on the project Groq key. Input: `016-edge-emptyish.json`; Expected: valid `ProbeSlot[]` JSON; Actual: `BadRequestError 400` / `NotFoundError 404`. Raise `maxTokens` for reasoning models (or switch default model to an enabled non-reasoning model supporting strict `json_schema`). | Open |

## Replies to requests addressed to me
- `janardhan` (`HANDOFF.md` & `docs/handoff/janardhan.md` P2.2 note): Measured human–human agreement between `data/annotations/teja/` and `data/annotations/janardhan/` (`30` requests, `399` slots): `298/399` (`74.69%`), `κ = 0.6180`, recorded in `docs/research/README.md`.

## Known issues
- `[PENDING FULL-MODE EVAL]` in `docs/report/README.md` is blocked by `src/server/llm/client.ts` `DEFAULT_MAX_TOKENS = 1024` truncating `openai/gpt-oss-120b` during `runProbe` (`400 json_validate_failed`) and `llama-3.3-70b-versatile` returning `404 model_not_found` (bug filed above for `sameer`).
- `[PENDING REAL RESPONSES]` (`P2.4`), `[PENDING 5 REAL SESSIONS]` (`P4.1` in `docs/user-testing/README.md` & `docs/report/README.md`), and `[INSERT REAL MEASURED VALUES BEFORE DEMO]` (`docs/demo/README.md`) await real human survey/interview/usability data from teja.
