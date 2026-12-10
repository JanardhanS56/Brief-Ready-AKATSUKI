# Handoff: janardhan
Describes the current state. Rewrite as things change. Only janardhan writes here.

## Working now
Phase 1 core pipeline (`janardhan/feat-verifier-labeler` ready for PR; next up: `segment()`, `findVagueTerms()`, `parseEntities()`, `classifyProject()`).

## Ready for others (function, file, how to call)
- `verifyQuote(original, claim, source)` in `src/server/pipeline/verifier.ts` — returns `Evidence | null` using whitespace/case normalisation, whole-word boundary enforcement, and D-1 offset recovery.
- `labelSlots(input)` in `src/server/pipeline/labeler.ts` — returns `{ items, rejected }` per `docs/PIPELINE.md` Figure 5; calls `computeSpread(a, b)` from `src/server/llm/probe.ts` with D-2 floor `0.25` for `unclear` and `1` for `missing` without effort readings.

## Requests (what I need from someone else)
| Date | For | Request | Status |
|---|---|---|---|
| 2026-12-10 | sameer | Implement `computeSpread` per D-2 (`labelSlots` already calls it and enforces the 0.25 `unclear` floor and `1` `missing` default). | Open |

## Replies to requests addressed to me

## Known issues
- `computeSpread` in `src/server/llm/probe.ts` is still a stub returning `0`, so `unclear` spread currently clamps at `0.25` in real calls until sameer implements Stage 4.
