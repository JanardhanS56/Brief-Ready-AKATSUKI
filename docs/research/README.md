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

## Phase 2: Annotations (`data/annotations/teja/`) & Gold Eval Set (`data/eval/gold/`)
- **P2.2 Annotator 1 (`teja`):** Labeled 30 corpus requests balanced across all 7 project types:
  - `website` (5): `001`, `002`, `006`, `007`, `008`
  - `landing_page` (5): `010`, `011`, `013`, `014`, `015`
  - `ecommerce` (5): `018`, `019`, `020`, `023`, `024`
  - `mobile_app` (4): `026`, `027`, `030`, `031`
  - `branding` (4): `034`, `035`, `038`, `039`
  - `content` (4): `041`, `042`, `045`, `046`
  - `other` (3): `049`, `050`, `052`
  - Independent second-annotator pass pending from a teammate (`data/annotations/<name>/`).
- **P2.3 Gold Set (`data/eval/gold/`):** 20 `GoldCase` files (`001`–`015` from real corpus across all 7 types + `016` empty-ish, `017` very long `030`, `018` non-English French `017`, `019` prompt-injection style, `020` already complete).
- **P2.4 Interviews & Survey:** Google Form & 5-minute interview guide prepared; awaiting real human responses (no synthetic answers).
