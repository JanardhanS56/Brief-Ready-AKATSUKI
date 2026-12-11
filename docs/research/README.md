# Research notes (teja)

## Phase 1: Real Request Corpus (`data/corpus/`)
- **Count:** 52 unique, PII-free public job requests (`001`–`052`), deduplicated from 53 raw entries (removed duplicate `donut-times-magazine`).
- **Source & consent:** `"public job post"`, `"consent": true`.
- **PII cleaning:** Personal names, emails, and URLs replaced with `[NAME]`, `[EMAIL]`, `[URL]`; `source_url` excluded from committed JSON files per [data/corpus/README.md](../../data/corpus/README.md).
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
