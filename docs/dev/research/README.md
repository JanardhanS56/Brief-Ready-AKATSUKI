# Research notes (teja)

## Status Summary (Resume Guide)

| Phase   | Task                                                                                         | Status                                          | Where / Next Action                                                                                                                        |
| ------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Phase 1 | P1.1 `version: 1` schemas (`landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`) | Done & merged                                   | `data/schemas/*.json`                                                                                                                      |
| Phase 1 | P1.2 Review `website.json` & `other.json` (`criticality`, `blocks`, `mergeGroup`)            | Done & merged                                   | `data/schemas/website.json`, `data/schemas/other.json`                                                                                     |
| Phase 1 | P1.3 Lexicon extended from real corpus wording (`version: 2`, 46 terms)                      | Done & merged                                   | `data/lexicon/vague-terms.json`                                                                                                            |
| Phase 1 | P1.4 Real request corpus (52 anonymized public requests)                                     | Done & merged                                   | `data/corpus/001-*.json` .. `052-*.json`                                                                                                   |
| Phase 2 | P2.1 Friendly & formal question wording across all 7 schemas                                 | Done & merged                                   | `data/schemas/*.json` (`0` identical pairs)                                                                                                |
| Phase 2 | P2.2 Two-annotator study (30 requests)                                                       | Done & merged (`κ = 0.6180`)                    | `data/annotations/teja/` vs `data/annotations/janardhan/` (`298/399`, `74.69%` agreement)                                                  |
| Phase 2 | P2.3 Gold eval set + 5 edge cases                                                            | Done & merged                                   | `data/eval/gold/001-*.json` .. `020-*.json`                                                                                                |
| Phase 2 | P2.4 Interviews (`13` complete) & survey (`30+`), real answers only                          | `13` interviews done; survey `[AWAITING INPUT]` | [p2.4-survey-responses.csv](./p2.4-survey-responses.csv), [p2.4-interviews.md](./p2.4-interviews.md), [p2.4-summary.md](./p2.4-summary.md) |
| Phase 3 | P3.1 Reply test cases (`full`, `partial`, `conflicting`, `off-topic`)                        | `7` fixtures ready (`data/eval/replies/`)       | Converted to `GoldCase`-compatible JSONs (`001`–`007`); `reconcile.test.ts` & `e2e/brief-flow.spec.ts` wiring requested via handoff        |
| Phase 4 | P4.1 5 usability sessions (time to copy; would send / edit / delete)                         | Scorecard ready; `[AWAITING INPUT]`             | `docs/dev/user-testing/README.md#L19-L24`                                                                                                  |
| Phase 4 | P4.2 README, disclosure, demo script, Round report (measured only)                           | Blueprint ready; `[AWAITING INPUT]`             | `README.md`, `docs/dev/demo/README.md#L29`, `docs/dev/report/README.md#L18-L22`                                                            |

---

## Phase 1: Real Request Corpus (`data/corpus/`)

- **Count:** 52 unique, PII-free public job requests (`001`–`052`), deduplicated from 53 raw entries (removed duplicate `donut-times-magazine`).
- **Source & consent:** `"public job post"`, `"consent": true`.
- **PII cleaning:** Personal names, emails, and URLs replaced with `[NAME]`, `[EMAIL]`, `[URL]`; `source_url` excluded from committed JSON files per [data/corpus/README.md](../../../data/corpus/README.md).
- **Distribution across `ProjectType`:**
  - `website`: 9 (`001`–`009`)
  - `landing_page`: 8 (`010`–`017`, includes 1 French non-English post `017` for robustness coverage)
  - `ecommerce`: 8 (`018`–`025`)
  - `mobile_app`: 8 (`026`–`033`)
  - `branding`: 7 (`034`–`040`)
  - `content`: 7 (`041`–`047`)
  - `other`: 5 (`048`–`052`)

## Phase 1: Vague-Term Lexicon (`data/lexicon/vague-terms.json`)

- Extended from `version: 1` (9 seed terms) to `version: 2` (46 terms) using vague wording observed directly across the 52 corpus requests (`style`, `scope`, `time`, `budget`).

## Phase 2: Annotations (`data/annotations/teja/`) & Gold Eval Set (`data/eval/gold/`)

- **P2.2 Annotator 1 (`teja`):** Labeled 30 corpus requests balanced across all 7 project types:
  - `website` (5): `001`, `002`, `006`, `007`, `008`
  - `landing_page` (5): `010`, `011`, `013`, `014`, `015`
  - `ecommerce` (5): `018`, `019`, `020`, `023`, `024`
  - `mobile_app` (4): `026`, `027`, `030`, `031`
  - `branding` (4): `034`, `035`, `038`, `039`
  - `content` (4): `041`, `042`, `045`, `046`
  - `other` (3): `049`, `050`, `052`
- **P2.2 Annotator 2 (`janardhan`) & Measured Agreement:**
  - `janardhan` independently labeled all 30 IDs in [data/annotations/janardhan/](../../../data/annotations/janardhan).
  - Measured via `cohensKappa` in [eval/metrics.ts](../../../eval/metrics.ts) across `399` slot pairs (`30` requests):
    - **Observed agreement:** `298 / 399` (`74.69%`)
    - **Human–human Cohen's κ:** `0.6180`
    - **Confusion matrix** (rows = `teja`, cols = `janardhan`):
      - `confirmed`: `90` confirmed, `39` unclear, `1` missing
      - `unclear`: `15` confirmed, `63` unclear, `6` missing
      - `missing`: `0` confirmed, `40` unclear, `145` missing
    - **Per `ProjectType` agreement / κ:** `content` (`87.5%`, `0.7955`), `website` (`80.0%`, `0.7009`), `mobile_app` (`75.0%`, `0.6175`), `landing_page` (`71.4%`, `0.5428`), `branding` (`71.2%`, `0.5586`), `ecommerce` (`69.3%`, `0.5426`), `other` (`66.7%`, `0.5248`).
    - `94` of `101` disagreements are adjacent `unclear` boundary calls (`confirmed↔unclear` or `missing↔unclear`); only `1` of `399` pairs crossed `confirmed↔missing`.
- **P2.3 Gold Set (`data/eval/gold/`):** 20 `GoldCase` files (`001`–`015` from real corpus across all 7 types + `016` empty-ish, `017` very long `030`, `018` non-English French `017`, `019` prompt-injection style, `020` already complete).
