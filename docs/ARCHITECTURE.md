# Architecture (plan section 10, Figure 8)

## Layers
    Browser (Next.js, React)
      PII masker -> API client
      Three panes: Original | Ledger | Brief (TipTap)
      composeBrief, ledger transitions, localStorage drafts (opt-in)
    Stateless API route (serverless)
      segmenter -> rule layer -> classifier + Decision Schema
      -> [LLM extractor || Divergence probe] -> grounding verifier
      -> labeler (decision ledger) -> question compiler
    Hosted LLM API (Groq, structured output)

## Folder map
| Path | Contents | Owner |
|---|---|---|
| src/contracts | Zod schemas, types, fixture | janardhan |
| src/server/pipeline | stages 0, 1, 2, 5, 6, reconcile | janardhan |
| src/server/llm | stages 3, 4, reply extraction | sameer |
| src/server/questions | stage 7 | sameer |
| src/shared | stage 8 composer, state transitions, data loader | janardhan |
| src/lib/privacy | PII mask and unmask (browser) | janardhan |
| src/app/api | routes, orchestration | janardhan |
| src/app, src/components, src/lib/client | UI | nikhil |
| data | schemas, lexicon, corpus, gold set | teja |
| eval | harness | janardhan |
| e2e | Playwright | nikhil |

## Stack
Next.js + React + TypeScript, Tailwind, TipTap, Zod, chrono-node, Groq SDK, Vitest, Playwright, Vercel, GitHub Actions. No database, no accounts, no integrations.

## Dependency direction
UI -> contracts, shared, lib. Routes -> server, shared, contracts. `server/*` never imports UI. Nothing in the browser imports `server/*`.
