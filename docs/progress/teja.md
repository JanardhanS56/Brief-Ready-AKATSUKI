# Progress: teja
Append only, newest at the bottom. Only teja writes here.
Entry template:

    ## YYYY-MM-DD HH:MM | branch
    - Done:
    - Commits: <hash> [level] summary
    - Next:
    - Blocked on:

## 2026-12-11 11:58 | teja/feat-corpus
- Done: P1.4 cleaned, deduplicated (53 -> 52), and formatted 52 PII-free public project requests across all 7 `ProjectType` categories (`website` 9, `landing_page` 8, `ecommerce` 8, `mobile_app` 8, `branding` 7, `content` 7, `other` 5); P1.3 extended `data/lexicon/vague-terms.json` (`version: 2`, 46 terms) from real corpus wording; documented collection summary in `docs/research/README.md`.
- Commits: `802a990` [major] add 52 anonymized public project requests across all 7 types; `3b7e3de` [major] extend vague-terms lexicon from real corpus wording
- Next: Phase 2 (`P2.1` question wording refinement, `P2.2` two-annotator labeling of 30 requests, `P2.3` `data/eval/gold`, `P2.4` interviews & survey).
- Blocked on: None for Phase 1 (`teja/feat-schemas` PR + `teja/feat-corpus` PR ready for review/merge).
