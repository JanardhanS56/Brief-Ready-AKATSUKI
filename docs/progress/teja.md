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
