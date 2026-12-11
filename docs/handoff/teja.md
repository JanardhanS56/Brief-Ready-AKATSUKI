# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- Phase 1 P1.1 & P1.2 complete on `teja/feat-schemas` (all 7 `data/schemas/*.json` files are `version: 1` with reviewed `criticality`, `blocks`, and `mergeGroup`, ready for PR merge).
- Next up: P1.4 (40–60 consented, PII-free requests in `data/corpus/`) and P1.3 (extend `data/lexicon/vague-terms.json` from real corpus wording) once real requests are collected.

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — loaded via `getSchema(projectType)` in `src/shared/data.ts` and validated by `DecisionSchema` in `data/validate.test.ts`.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|

## Replies to requests addressed to me
- `janardhan` / `sameer` (`data/eval/gold` note in `HANDOFF.md` & `docs/handoff/sameer.md`): Will create gold cases in Phase 2 (`P2.3`) after finishing Phase 1 real corpus collection (`P1.4`) and two-annotator labeling (`P2.2`).

## Known issues
- None blocking; `data/corpus/` and `data/lexicon/` extension await real consented requests from teja (no synthetic research data).
