# Research notes (teja)

## Status Summary (Resume Guide)

| Phase | Task | Status | Where / Next Action |
|---|---|---|---|
| Phase 1 | P1.1 `version: 1` schemas (`landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`) | Done & merged | `data/schemas/*.json` |
| Phase 1 | P1.2 Review `website.json` & `other.json` (`criticality`, `blocks`, `mergeGroup`) | Done & merged | `data/schemas/website.json`, `data/schemas/other.json` |
| Phase 1 | P1.3 Lexicon extended from real corpus wording (`version: 2`, 46 terms) | Done & merged | `data/lexicon/vague-terms.json` |
| Phase 1 | P1.4 Real request corpus (52 anonymized public requests) | Done & merged | `data/corpus/001-*.json` .. `052-*.json` |
| Phase 2 | P2.1 Friendly & formal question wording across all 7 schemas | Done & merged | `data/schemas/*.json` (`0` identical pairs) |
| Phase 2 | P2.2 Two-annotator study (30 requests) | Teja done; Annotator 2 pending | `data/annotations/teja/` merged; awaiting teammate `data/annotations/<name>/` |
| Phase 2 | P2.3 Gold eval set + 5 edge cases | Done & merged | `data/eval/gold/001-*.json` .. `020-*.json` |
| Phase 2 | P2.4 Interviews (8–10) & survey (30+), real answers only | Guide ready; awaiting real responses | See [p2-survey-and-interview-guide.md](./p2-survey-and-interview-guide.md) |
| Phase 3 | P3.1 Reply test cases (`full`, `partial`, `conflicting`, `off-topic`) | 6 real pairs collected | See [p3-reply-leads.md](./p3-reply-leads.md); collect ~6–10 more `full`/`conflicting`/`off_topic` pairs |
| Phase 4 | P4.1 5 usability sessions (time to copy; would send / edit / delete) | Not started | `docs/user-testing/` (run after deployed app & P2.4) |
| Phase 4 | P4.2 README, disclosure, demo script, Round report (measured only) | Not started | `README.md`, `docs/demo/`, `docs/report/` |

---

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
- **Instructions for Teammate (Annotator 2) & Next Agent:**
  1. Teammate (`janardhan`, `sameer`, or `nikhil`) pulls `main`, does **not** open `data/annotations/teja/`, and writes `{ "id": "NNN", "labels": { "<slot>": "confirmed | unclear | missing" } }` for those exact 30 IDs in `data/annotations/<their-name>/NNN.json`.
  2. Once Annotator 2's PR merges, compute human–human agreement using `cohensKappa` in `eval/metrics.ts` and record the measured κ here and in `docs/report/`.
- **P2.3 Gold Set (`data/eval/gold/`):** 20 `GoldCase` files (`001`–`015` from real corpus across all 7 types + `016` empty-ish, `017` very long `030`, `018` non-English French `017`, `019` prompt-injection style, `020` already complete).
