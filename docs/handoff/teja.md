# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- Phase 1 complete:
  - P1.1 & P1.2 (merged to `main` via `teja/feat-schemas`): all 7 `data/schemas/*.json` files are `version: 1` with reviewed `criticality`, `blocks`, and `mergeGroup`.
  - P1.4 & P1.3 (`teja/feat-corpus`): 52 anonymized real requests in `data/corpus/` (`001`–`052`) and corpus-grounded `data/lexicon/vague-terms.json` (`version: 2`, 46 terms).
- Next up: Phase 2 (`P2.1` question wording review, `P2.2` 30-request two-annotator study, `P2.3` `data/eval/gold` set, `P2.4` 8–10 interviews & 30+ survey).

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — loaded via `getSchema(projectType)` in `src/shared/data.ts` and validated by `DecisionSchema` in `data/validate.test.ts`.
- `data/corpus/001-*.json` .. `052-*.json` — 52 PII-free real requests across all 7 `ProjectType` categories (`website`, `landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`, `other`).
- `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) — loaded via `getLexicon()` in `src/shared/data.ts` and validated by `Lexicon` in `data/validate.test.ts`.
- `docs/research/README.md` — Phase 1 corpus distribution and lexicon summary.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|

## Replies to requests addressed to me
- `janardhan` / `sameer` (`data/eval/gold` note in `HANDOFF.md` & `docs/handoff/sameer.md`): Phase 1 schemas (`version: 1`) and corpus (`52` requests) are ready; `data/eval/gold` cases will follow in Phase 2 (`P2.2` two-annotator labeling + `P2.3` gold set).

## Known issues
- None blocking; `teja/feat-corpus` merges cleanly with `main` and passes `npm run check` and `npm run boundaries`.
