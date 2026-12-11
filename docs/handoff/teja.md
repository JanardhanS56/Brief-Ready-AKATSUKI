# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- Phase 2 P2.1 complete on `teja/feat-question-wording` (all 7 `data/schemas/*.json` files now have distinct, jargon-free `friendly` and `formal` question wording).
- Phase 1 P1.3 & P1.4 (`52` anonymized corpus requests + `version: 2` lexicon) are on PR #13 (`teja/feat-corpus`, conflict-resolved and ready to merge).
- Next up: P2.2 (`30` annotations in `data/annotations/teja/` + independent second annotator), P2.3 (`data/eval/gold/` with edge cases), and P2.4 (`8–10` interviews & `30+` survey, real answers only).

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — loaded via `getSchema(projectType)` in `src/shared/data.ts`, validated by `DecisionSchema` in `data/validate.test.ts`, with distinct `friendly` / `formal` wording for `formatQuestionsMessage`.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-11 | janardhan | Merge PR #13 (`teja/feat-corpus`) and run `npm run progress` to refresh `PROGRESS.md`; also confirm who can serve as second independent annotator for P2.2 (30 corpus requests in `data/annotations/<name>/`). | Open |

## Replies to requests addressed to me
- `janardhan` / `sameer` (`data/eval/gold` note in `HANDOFF.md` & `docs/handoff/sameer.md`): P2.1 question wording is ready; P2.2 annotations and P2.3 `data/eval/gold` cases will follow right after PR #13 (`teja/feat-corpus`) merges to `main`.

## Known issues
- `P2.2` / `P2.3` await PR #13 (`teja/feat-corpus`) merge to `main`; `P2.4` awaits real freelancer interview transcripts and survey responses.
