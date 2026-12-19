# HANDOFF (lead-owned team state)

Per-member detail: `docs/dev/handoff/<name>.md`. History: `docs/dev/progress/<name>.md`, board: `docs/dev/PROGRESS.md`.

## Current phase

Round 3 code and datasets on `main` (`1d06ec8`) are integrated (`janardhan` Phases 1–2, `sameer` Round 3 Phases 1–3, `teja` Round 3 Phases 1–3, and `nikhil` Glacier Mint redesign `#47`–`#48`). Round 3 Phase 3 integration verification (`integration/round3-phase3`) ran `boundaries`, `check`, `e2e`, `eval` (`rules_only`, `25` cases), `eval:full` (`25` cases via `GROQ_MODEL=openai/gpt-oss-20b`), and live Vercel smoke testing on `https://brief-ready-akatsuki.vercel.app/`.

Remaining before release sign-off:

- Live Vercel environment (`https://brief-ready-akatsuki.vercel.app/`) currently returns `mode: "rules_only"` on `/api/analyze` (the default `openai/gpt-oss-120b` model on the project Groq key hit a `10 RPD` limit; switching `GROQ_MODEL=openai/gpt-oss-20b` restores `full` mode with `100 RPD` / `8,000 TPM`).
- `nikhil` shipped the Glacier Mint redesign (`#47`–`#48`) rather than Scope Baseline diff, Print/PDF export, or `#q=` Tap-to-Answer UI, and `GET /favicon.ico` returns `404` on Vercel.
- `teja` `P4.1` usability sessions (`5` participants) and `R26`–`R30` survey rows remain `[AWAITING INPUT]`.

## What works today

- Live app at `https://brief-ready-akatsuki.vercel.app/` serves the Glacier Mint three-tab workspace (`Review`, `Client questions`, `Client reply`), client-side PII masking before `/api/analyze` and `/api/reconcile`, Builder decision edit/revert in the TipTap brief, Friendly/Formal question switching and clipboard copy, and clean mobile stacking (`375x812`).
- `POST /api/analyze` and `POST /api/reconcile` run per-IP rate limiting (`20 req/min` with optional Upstash Redis REST backing and silent in-memory fallback), `32 KiB` body cap, `Promise.allSettled` LLM execution, exact-span grounding verification, and `rules_only` fallback.
- Automated suites pass on `integration/round3-phase3`:
  - `npm run boundaries`: pass
  - `npm run check`: `tsc --noEmit`, `vitest run` (`37` files / `206` tests), `prettier --check`, `next build`
  - `npm run e2e`: `2/2` Playwright tests pass
  - `npm run eval` (`rules_only`, `25` cases): `0` crashes, `unsupportedConfirmedRate: 0`, `missingRecall: 1`, `kappa: 0`
  - `npm run eval:full` (`25` cases, `GROQ_MODEL=openai/gpt-oss-20b`, `--delay-ms 15000`): `0` crashes, `unsupportedConfirmedRate: 0`, `missingRecall: 0.6918`, `kappa: 0.2993`, `durationMs: 821806` (default `openai/gpt-oss-120b` failed on cases `007`–`025` with `429` due to a `10 RPD` org limit).
- Datasets on `main`: `7` tap-ready `v1` schemas, `82`-term `v4` vague lexicon, `52` corpus requests, `30` `teja`/`janardhan` paired annotations (`κ = 0.6180`), `13` P2.4 interviews, `25` P2.4 survey responses, `25` gold eval cases (`001..025`), and `10` reply reconciliation fixtures (`001..010`).

## Stub owners

- janardhan: none
- sameer: none
- nikhil: none
- teja: `P4.1` live usability sessions (`5` rows), `R26`–`R30` survey responses

## Open team notes

- `sameer`: Review `DEFAULT_GROQ_MODEL` in `src/server/llm/client.ts` (`openai/gpt-oss-120b` is capped at `10 RPD` on the project Groq key vs `100 RPD` on `openai/gpt-oss-20b`), and refresh `docs/dev/handoff/sameer.md`.
- `nikhil`: Add `favicon.ico` (fixes live `404`), implement Round 3 Scope Baseline diff / Print PDF / `#q=` Tap-to-Answer UI if still in scope, and wire `data/eval/replies/` fixtures into `e2e/brief-flow.spec.ts`.
- `teja`: Update `docs/dev/report/README.md` with the verified `25`-case `eval:full` numbers once reviewed.
