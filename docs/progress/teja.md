# Progress: teja
Append only, newest at the bottom. Only teja writes here.
Entry template:

    ## YYYY-MM-DD HH:MM | branch
    - Done:
    - Commits: <hash> [level] summary
    - Next:
    - Blocked on:

## 2026-12-11 11:13 | teja/feat-schemas
- Done: P1.1 replaced version 0 placeholders with real version 1 `DecisionSchema` slots for `landing_page`, `ecommerce`, `mobile_app`, `branding`, and `content`; P1.2 reviewed and aligned `blocks` and `mergeGroup` across `website.json` and `other.json`. Validated via `data/validate.test.ts` and `npm run check`.
- Commits: `10dd579` [major] replace v0 placeholders with v1 slots for 5 project types; `6fdeb2f` [minor] align blocks and mergeGroup across website and other schemas
- Next: P1.3 & P1.4 (collect, scrub PII, and format 40–60 real consented client requests into `data/corpus/`, then extend `data/lexicon/vague-terms.json` from real corpus wording).
- Blocked on: Real client requests / public job posts from teja for `data/corpus/` (per rule: never invent research data).

## 2026-12-11 11:58 | teja/feat-corpus
- Done: P1.4 cleaned, deduplicated (53 -> 52), and formatted 52 PII-free public project requests across all 7 `ProjectType` categories (`website` 9, `landing_page` 8, `ecommerce` 8, `mobile_app` 8, `branding` 7, `content` 7, `other` 5); P1.3 extended `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) from real corpus wording; documented collection summary in `docs/research/README.md`.
- Commits: `802a990` [major] add 52 anonymized public project requests across all 7 types; `3b7e3de` [major] extend vague-terms lexicon from real corpus wording
- Next: Phase 2 (`P2.1` question wording refinement, `P2.2` two-annotator labeling of 30 requests, `P2.3` `data/eval/gold`, `P2.4` interviews & survey).
- Blocked on: None for Phase 1 (`teja/feat-schemas` merged; `teja/feat-corpus` PR ready for merge).

## 2026-12-11 12:24 | teja/feat-question-wording
- Done: P2.1 updated `website.json` and `other.json` so every slot across all 7 `data/schemas/*.json` files has distinct, jargon-free `friendly` (conversational) and `formal` (structured) question wording.
- Commits: `c8d31b0` [major] differentiate friendly and formal question wording across all schemas
- Next: P2.2 (30-request annotation in `data/annotations/teja/` + second independent annotator), P2.3 (`data/eval/gold/` including edge cases), and P2.4 (real interviews 8–10 and survey 30+).
- Blocked on: PR #13 (`teja/feat-corpus`) merge to `main` for `data/corpus/` baseline on `main`; second teammate annotator for P2.2; real user answers from teja for P2.4.
