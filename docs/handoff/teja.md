# Handoff: teja
Describes the current state. Rewrite as things change. Only teja writes here.

## Working now
- **Paused cleanly for teammate pass (`P2.2` Annotator 2) and primary user research (`P2.4`):**
  - Merged on `main`: Phase 1 (`P1.1`–`P1.4` schemas v1, 52 corpus files, lexicon v2 with 46 terms) + Phase 2 `P2.1` (`friendly`/`formal` questions across all 7 schemas), `P2.2` (`teja`'s 30 annotations in `data/annotations/teja/`), and `P2.3` (20 `GoldCase` files in `data/eval/gold/`).
  - Added resume guides on `teja/docs-handoff`: [docs/research/README.md](../research/README.md), [docs/research/p2-survey-and-interview-guide.md](../research/p2-survey-and-interview-guide.md), and [docs/research/p3-reply-leads.md](../research/p3-reply-leads.md).
- **Where the next agent should resume:**
  1. Once a teammate commits their independent 30-request labels into `data/annotations/<their-name>/` for the IDs in `docs/research/README.md`, compute human–human Cohen's κ (`eval/metrics.ts`) and record it in `docs/research/` & `docs/report/`.
  2. When Teja supplies real Google Form survey CSV (30+) and 5-min interview notes (8–10), scrub PII and summarize measured findings for `P2.4`.
  3. Proceed to Phase 3 `P3.1` (expand the 6 saved reply pairs in `docs/research/p3-reply-leads.md` to full/partial/conflicting/off-topic test cases), then Phase 4 (`P4.1` 5 usability sessions in `docs/user-testing/`, `P4.2` `README.md` + `docs/demo/` + `docs/report/` with measured numbers only).

## Ready for others (function, file, how to call)
- `data/schemas/{landing_page,ecommerce,mobile_app,branding,content,website,other}.json` (`version: 1`) — distinct `friendly` / `formal` wording, loaded via `getSchema(projectType)` in `src/shared/data.ts`.
- `data/corpus/001-*.json` .. `052-*.json` — 52 PII-free real requests across all 7 `ProjectType` categories.
- `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) — loaded via `getLexicon()` in `src/shared/data.ts`.
- `data/annotations/teja/{001..052}.json` — 30 labeled corpus requests by `teja` (`confirmed | unclear | missing` per slot).
- `data/eval/gold/001-*.json` .. `020-*.json` — 20 `GoldCase` files (15 real corpus + 5 edge cases) ready for `npm run eval` (`eval/run.ts` + CI).
- `docs/research/README.md`, `docs/research/p2-survey-and-interview-guide.md`, `docs/research/p3-reply-leads.md` — full resume checklist, survey/interview guide, and 6 collected P3.1 reply leads.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-11 | janardhan | Run `npm run progress` on `main` to refresh `PROGRESS.md`, and assign a second independent annotator (`janardhan`, `sameer`, or `nikhil`) to label the 30 corpus IDs listed in `docs/research/README.md` into `data/annotations/<name>/` without opening `data/annotations/teja/`. | Open |
| 2026-12-11 | sameer | Re-run `npm run eval` with `GROQ_API_KEY` set against the 20 new `data/eval/gold/` cases and share measured `unsupportedConfirmedRate`, `missingRecall`, and `kappa`. | Open |

## Replies to requests addressed to me
- `janardhan` / `sameer` (`data/eval/gold` note in `HANDOFF.md` & `docs/handoff/sameer.md`): `20` gold cases (including all 5 required edge cases) are now merged on `main`. `npm run eval` passes in `rules_only` mode (`20` cases, `0` crashes, `0` unsupported Confirmed).

## Known issues
- P2.2 human–human Cohen's κ awaits a second teammate annotator; P2.4 awaits real freelancer interview transcripts and survey responses; P3.1 needs ~6–10 more real reply pairs (`full`, `conflicting`, `off_topic`).
