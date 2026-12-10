# HANDOFF (lead-owned team state)
Per-member detail: `docs/handoff/<name>.md`. History: `docs/progress/<name>.md`, board: `PROGRESS.md`.

## Current phase
Phase 0 complete: scaffold, contracts, stubs, rules. Phase 1 next.

## What works today
- `npm run dev` serves a placeholder page.
- `POST /api/analyze` returns the fixture `src/contracts/fixtures/bakery.json`.
- Pipeline and LLM functions are safe stubs. Nothing can be labelled Confirmed by them.
- `composeBrief`, `userEdit`, `revert` have minimal versions.

## Stub owners
- janardhan: segmenter, rules, classifier, verifier, labeler, reconcile, mask
- sameer: extractor, probe, computeSpread, reply-extractor, compiler
- nikhil: page.tsx and all UI
- teja: real slots for the version 0 schemas (landing_page, ecommerce, mobile_app, branding, content)

## Open team notes
None.
