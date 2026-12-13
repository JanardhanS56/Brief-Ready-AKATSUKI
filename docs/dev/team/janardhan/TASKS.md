# Tasks: janardhan (Team lead, backend and reliability)
Owns: src/contracts, src/server/pipeline, src/shared, src/lib/privacy, src/app/api, eval, scripts, CI, root config, docs
Lead-owned file: report status in your progress file, do not tick boxes here.

## Phase 1: core
1. P1.1 segment(): sentences with exact offsets; test `text.slice(start,end)===sentence`
2. P1.2 findVagueTerms(): whole-word, case-insensitive, multi-word terms; parseEntities() with chrono-node
3. P1.3 classifyProject(): keyword rules, fallback `other`
4. P1.4 verifyQuote(): whitespace/case normalisation with offsets mapped back to original (D-1); tests for fake, paraphrased, partial-word and repeated quotes
5. P1.5 labelSlots(): PIPELINE.md flowchart exactly; one test per branch; log rejected claims in the response only
6. P1.6 maskPII/unmaskResponse(): emails, phones, URLs, names (D-7); offset round-trip tests
7. P1.7 /api/analyze: orchestrate stages, Promise.all for LLM calls, rules_only fallback, validate with AnalyzeResponse, remove fixture

## Phase 2: full flow
1. P2.1 composeBrief(): wording, checklist from confirmed deliverables, Builder decision marking
2. P2.2 Eval harness: three metrics in EVALUATION.md plus kappa
3. P2.3 Rate limit per IP, input cap, safe errors
4. P2.4 CI green, Vercel deploy

## Phase 3: reconciliation
1. P3.1 reconcile(): verify against the reply (source=reply), promote, flag conflicts, never silently overwrite user_set
2. P3.2 /api/reconcile route

## Phase 4: reliability
1. P4.1 Fix eval failures; injection and robustness tests
2. P4.2 Security pass: no text in logs, no key in client bundle
