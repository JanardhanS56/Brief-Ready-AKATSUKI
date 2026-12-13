# Tasks: sameer (AI pipeline lead)
Owns: src/server/llm, src/server/questions
Lead-owned file: report status in your progress file, do not tick boxes here.

## Phase 1: core
1. P1.1 `src/server/llm/client.ts`: provider interface plus Groq implementation, GROQ_MODEL, strict json_schema, timeout, bounded retry, Zod validation
2. P1.2 `prompts.ts`: versioned prompts; request inside delimiters, treated as data
3. P1.3 extractClaims(): response `{claims: RawClaim[]}`; quotes copied verbatim; unknown slot ids dropped
4. P1.4 runProbe(): Reader A strictest, Reader B broadest, neither contradicts the text; every schema slot; comparable `normalized` values; effort 1-5; quote or null
5. P1.5 computeSpread(): D-2; unit tests with mocked client (no network in tests)

## Phase 2: full flow
1. P2.1 compileQuestions(): score, merge by mergeGroup, top 5-7, mustAsk, friendly and formal, readings as options
2. P2.2 Test: website reference case ranks deadline and pages first

## Phase 3: reconciliation
1. P3.1 extractReplyClaims(): claims for open or conflicting slots, quotes from the reply only

## Phase 4: reliability
1. P4.1 Tune prompts against `npm run eval`; record before and after
2. P4.2 Reduce latency and tokens
