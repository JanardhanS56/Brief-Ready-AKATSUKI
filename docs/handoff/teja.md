# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- Phase 1 (P1.1–P1.4) and Phase 2 P2.1 are complete:
  - `main` (`teja/feat-schemas` & `teja/feat-question-wording`): all 7 `data/schemas/*.json` files at `version: 1` with reviewed `criticality`, `blocks`, `mergeGroup`, and distinct `friendly` / `formal` question wording.
  - `teja/feat-corpus` (PR #13): 52 anonymized real requests in `data/corpus/` (`001`–`052`), corpus-grounded `data/lexicon/vague-terms.json` (`version: 2`, 46 terms), and [docs/research/README.md](../research/README.md).
- Next up: P2.2 (`30` annotations in `data/annotations/teja/` + independent second annotator), P2.3 (`data/eval/gold/` with edge cases), and P2.4 (`8–10` interviews & `30+` survey, real answers only).

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — loaded via `getSchema(projectType)` in `src/shared/data.ts`, validated by `DecisionSchema` in `data/validate.test.ts`, with distinct `friendly` / `formal` wording for `formatQuestionsMessage`.
- `data/corpus/001-*.json` .. `052-*.json` — 52 PII-free real requests across all 7 `ProjectType` categories (`website`, `landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`, `other`).
- `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) — loaded via `getLexicon()` in `src/shared/data.ts` and validated by `Lexicon` in `data/validate.test.ts`.
- `docs/research/README.md` — Phase 1 corpus distribution and lexicon summary.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-11 | janardhan | Merge PR #13 (`teja/feat-corpus`) and run `npm run progress` to refresh `PROGRESS.md`; also confirm who can serve as second independent annotator for P2.2 (30 corpus requests in `data/annotations/<name>/`). | Open |

## Replies to requests addressed to me
- `janardhan` / `sameer` (`data/eval/gold` note in `HANDOFF.md` & `docs/handoff/sameer.md`): P1 schemas, corpus (`52` requests), lexicon (`46` terms), and P2.1 question wording are ready; P2.2 annotations and P2.3 `data/eval/gold` cases will follow right after PR #13 merges to `main`.

## Known issues
- `P2.2` / `P2.3` await PR #13 (`teja/feat-corpus`) merge to `main`; `P2.4` awaits real freelancer interview transcripts and survey responses.
