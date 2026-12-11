# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- Phase 1 (P1.1–P1.4) and Phase 2 P2.1 are merged on `main`.
- Phase 2 P2.2 (teja's 30 annotations in `data/annotations/teja/`) & P2.3 (`20` gold cases in `data/eval/gold/` including the 5 required edge cases) are complete on `teja/feat-annotations-gold`, verified with `npm run eval`, `npm run check`, and `npm run boundaries`.
- Next up: second independent teammate annotator for P2.2 + human–human kappa, real P2.4 interviews (`8–10`) and survey (`30+`), then Phase 3 `P3.1` reply test cases.

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — distinct `friendly` / `formal` wording, loaded via `getSchema(projectType)` in `src/shared/data.ts`.
- `data/corpus/001-*.json` .. `052-*.json` — 52 PII-free real requests across all 7 `ProjectType` categories.
- `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) — loaded via `getLexicon()` in `src/shared/data.ts`.
- `data/annotations/teja/{001..052}.json` — 30 labeled corpus requests by `teja` (`confirmed | unclear | missing` per slot).
- `data/eval/gold/001-*.json` .. `020-*.json` — 20 `GoldCase` files (15 real corpus + 5 edge cases) ready for `npm run eval` (`eval/run.ts` + CI).

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-11 | janardhan | Run `npm run progress` after merge to refresh `PROGRESS.md`, and assign a second independent annotator (you, `sameer`, or `nikhil`) to label the 30 corpus IDs listed in `docs/research/README.md` into `data/annotations/<name>/` without opening `data/annotations/teja/`. | Open |

## Replies to requests addressed to me
- `janardhan` / `sameer` (`data/eval/gold` note in `HANDOFF.md` & `docs/handoff/sameer.md`): `20` gold cases (including all 5 required edge cases) are now in `data/eval/gold/` on `teja/feat-annotations-gold`. `npm run eval` passes in `rules_only` mode (`20` cases, `0` crashes, `0` unsupported Confirmed); `sameer` can now run `npm run eval` with `GROQ_API_KEY` for full LLM metrics.

## Known issues
- P2.2 human–human Cohen's kappa awaits a second teammate annotator; P2.4 awaits real freelancer interview transcripts and survey responses.
