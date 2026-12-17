# Tasks: Janardhan (`Team Lead — Bug Fixes, Reliability & System Optimizations`) — Round 3

- **Owns:** `src/contracts/`, `src/shared/`, `src/server/pipeline/`, `src/lib/privacy/`, `src/app/api/`, `eval/`, `.github/`, `.githooks/`, `scripts/`, `ownership.json`, `package.json`, root configs, `docs/` (excluding teammates' personal `handoff/<name>` and `progress/<name>` files).
- **Prior Rounds (1–2):** Phases 1–4 complete, lead-takeover fixes merged (`#39`–`#42`), `eval:full` baseline verified (`0` crashes, `0%` unsupported `Confirmed`, `86.4%` missing recall, `κ = 0.3279`), P2.4 research (`13` interviews, `25` survey responses) + GitHub standards complete.
- **Role in Round 3:** Keep the other 3 members unblocked on their deliverables (`sameer` AI/`κ`/multilingual, `teja` datasets/schemas/`P4.1` testing/report, `nikhil` Scope Baseline/TipTap sync/PDF/`#q=` UI) while fixing pipeline/privacy bugs, tightening deterministic accuracy, optimizing speed/serverless reliability, handling any contract updates (`src/contracts/`), and integrating final Round 3 PRs cleanly.

---

## (i) Simple Explanation & Team Coordination

### What You Are Doing in Round 3
While Sameer, Teja, and Nikhil each build one core Round 3 upgrade independently, you act as **the stabilizer, optimizer, and integrator**:
1. **Fix Pipeline Mismatches & Boost Deterministic Speed/Accuracy:** Make sure keyword classification (`classifier.ts`) and numeric/date entity rules (`rules.ts`) understand multilingual/code-mixed inputs instead of dropping them into `"Other"`, tighten canonical value matching (`labeler.ts`, `reconcile.ts`) where minor formatting differences hurt `κ` without risking hallucinations, and refine PII masking edge cases (`mask.ts`).
2. **Optimize Runtime, Rate Limiting & CI Latency:** Speed up repeated schema/lexicon/eval execution, keep API routes fast and resilient on Vercel serverless instances (`rate-limit.ts`, `/api/analyze`, `/api/reconcile`), add optional distributed rate-limit persistence if env vars are present (with seamless in-memory fallback), and ensure Vitest/Playwright CI stays fast and deterministic.
3. **Unblock Teammates, Verify Live Deployment & Integrate PRs:** Fulfill any contract/helper requests in `docs/dev/handoff/*.md`, merge teammate PRs cleanly (merge commits only, no squash), smoke-test the live Vercel app in real **Full** LLM mode (`https://brief-ready-akatsuki.vercel.app/`), and keep `docs/dev/PROGRESS.md` synced.

### Independence & Coordination Notes
- **Phase 1 and Phase 2 start immediately with zero blockers** inside `src/server/pipeline/`, `src/lib/privacy/`, `src/app/api/`, and `eval/`.
- **Check Teammate Handoffs Regularly (`docs/dev/handoff/{sameer,teja,nikhil}.md`):**
  - If **Sameer** finds `labelSlots()` rejecting valid agreements due to superficial normalization differences (`"2500_usd"` vs. `"$2,500"`) or flags missing non-English patterns in `classifier.ts`, prioritize that fix in Phase 1.
  - If **Nikhil** or **Teja** requests an optional field in `src/contracts/index.ts` (keep schema changes backwards-compatible with `.optional()` so no existing branch breaks!), update `src/contracts/` first and bump only what's needed before merging.
  - **Phase 3 (Integration & Live Verification)** waits until Sameer, Nikhil, and Teja finish their branches so you run end-to-end QA, refresh `docs/dev/PROGRESS.md`, and verify the live Vercel deployment.

---

## (ii) Technical Description & Roadmap

### Owned Areas & System Optimization Targets
- **Deterministic NLP & Grounding:** `src/server/pipeline/{classifier,rules,segmenter,verifier,labeler,reconcile,llm-stages,rate-limit}.ts`
- **Privacy & Shared Logic:** `src/lib/privacy/mask.ts`, `src/shared/{data,ledger,composer/index}.ts`, `src/contracts/index.ts`
- **API & Eval Harness:** `src/app/api/{analyze,reconcile}/route.ts`, `eval/{run,metrics}.ts`
- **DevOps & Docs:** `vitest.config.ts`, `scripts/*`, `ownership.json`, `docs/dev/{HANDOFF,PROGRESS}.md`, `docs/DECISIONS.md`

#### 3-Phase Roadmap
1. **Phase 1 — Deterministic Pipeline Bug Fixes, Normalization Synergy & Multilingual Rule Hardening**
   - **Multilingual rules (`classifier.ts`, `rules.ts`):** Extend keyword classification weights for common French/Spanish/Hinglish commerce, landing-page, mobile-app, branding, and content cues (preserving all existing English tests and `"other"` fallback on unrelated inputs), and ensure Indian/regional currency wording (`₹`, `Rs`, `INR`, `lakhs`?) or date formats parse cleanly via `rules.ts` without breaking existing `rules.test.ts` snapshots.
   - **Labeler normalization (`labeler.ts`):** Audit `normalizeValue()` and `claimMatchesProbe()` against `eval:full` mismatches to unify benign canonical differences (e.g., underscores, leading `"within "`/`"~"`, currency punctuation `$2,500` vs `2500`), strictly keeping `unsupportedConfirmedRate === 0%` (`D-3`) and recording any rule refinement in `docs/DECISIONS.md`.
   - **PII masking edge cases (`mask.ts`):** Review international/Indian mobile formatting (`+91 ...`, `0`-prefixed 10-digit), handle zero-width/bidi whitespace cleanly in `verifyQuote()` & `maskPII()`, and guard multi-turn offset shifting on long threads (`reconcile.ts`).
2. **Phase 2 — API Performance, Rate-Limiter Hardening, Multi-Turn Reconciliation & Test Optimization**
   - **Shared-capable serverless rate limiting (`rate-limit.ts`):** Support optional Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` via standard `fetch`, zero extra npm dependencies) with clean fallback to the existing `Map` store on cold starts/local runs, plus unit tests mocking `fetch` failure cleanly.
   - **Multi-turn & structured-reply robustness (`reconcile.ts`, `/api/reconcile/route.ts`):** Add strict boundary/unit tests verifying rapid sequential `reconcile()` calls (structured tap-reply strings + contradicting late additions against `user_set` / `confirmed` slots) preserve evidence provenance (`source="reply"`) and never swallow conflicts.
   - **Test & eval speed optimization (`vitest.config.ts`, `eval/run.ts`):** Benchmark `vitest.config.ts` pool/isolation settings safely (only adopt faster settings if every mocked test in `src/` stays 100% isolated and green), and consider optional `--case <id>` or timing breakdown output in `eval/run.ts` so teammates debug `κ` faster without exposing PII or text.
3. **Phase 3 — Cross-Team Contract Alignment, PR Integration, Live Vercel Verification & Final Audit**
   - Process all `## Requests` in `docs/dev/handoff/{sameer,teja,nikhil}.md` (`src/contracts/`, `ownership.json` only if explicitly needed).
   - Merge completed Round 3 teammate PRs into `main` sequentially with merge commits (`git merge --no-ff` via GitHub PR), resolving any `HANDOFF.md` / `docs/dev/` conflicts cleanly.
   - Run full post-merge gates (`npm run boundaries`, `npm run check`, `npm run e2e`, `npm run eval`, `npm run eval:full`), regenerate `docs/dev/PROGRESS.md` (`npm run progress`), verify `https://brief-ready-akatsuki.vercel.app/` runs in **Full** LLM mode cleanly on desktop + mobile with zero console errors or PII leaks in network payloads, and sign off final `Updated plan PDF for BriefReady.pdf` / `docs/dev/report/README.md` consistency.

---

## (iii) Master Prompts (Phase by Phase)

Copy-paste **one phase prompt at a time** into your coding agent inside `d:\Brief-Ready`.

### Phase 1 Master Prompt — Pipeline Bug Fixes, Normalization & Multilingual Rules
```text
You are working on BriefReady (`d:\Brief-Ready`) as Team Lead Janardhan. Focus strictly on `src/server/pipeline/`, `src/lib/privacy/mask.ts`, and `docs/DECISIONS.md` (plus `docs/dev/progress/janardhan.md` and `docs/dev/handoff/janardhan.md`). Do NOT weaken existing tests or violate any invariant in `AGENTS.md`.

Goal (Round 3 — Phase 1): Improve deterministic classification, safe canonical value matching in `labelSlots()`, and PII offset robustness to support Round 3 multilingual and scope-change workflows.

Steps:
1. Read `AGENTS.md`, `docs/DECISIONS.md`, `src/server/pipeline/classifier.ts`, `src/server/pipeline/rules.ts`, `src/server/pipeline/labeler.ts`, `src/lib/privacy/mask.ts`, and `docs/dev/handoff/*.md` (check for any requests from Sameer or Teja).
2. In `src/server/pipeline/classifier.ts`: add cautious keyword patterns for common code-mixed / French / Spanish / Hinglish project cues (keeping all existing English expectations and `"other"` fallback intact). Update `classifier.test.ts`.
3. In `src/server/pipeline/labeler.ts`: analyze `normalizeValue()` and `claimMatchesProbe()` to normalize benign formatting mismatches (punctuation/currency commas/dashes/whitespace) while strictly holding `unsupportedConfirmedRate === 0%` (`D-3`). Keep every existing branch test in `labeler.test.ts` passing and add new regression tests.
4. In `src/lib/privacy/mask.ts`: check international/spaced phone & WhatsApp formats and verify zero offset drift in `mask.test.ts` across multi-turn `REPLY_` tokens with accented/non-ASCII characters.
5. Run `npm run boundaries`, `npm run check`, and `npm run eval:full` (ensure `unsupportedConfirmedRate: 0`, `crashes: 0`, and note `κ` impact). Update `docs/DECISIONS.md` if any subtle matching rule changed, and log work in `docs/dev/progress/janardhan.md`.
```

### Phase 2 Master Prompt — Serverless Rate-Limit Hardening, Reconcile Edge Cases & Eval/CI Speed
```text
You are working on BriefReady (`d:\Brief-Ready`) as Team Lead Janardhan (`src/server/pipeline/`, `src/app/api/`, `eval/`, `vitest.config.ts`, `docs/dev/progress/janardhan.md`).

Goal (Round 3 — Phase 2): Harden serverless rate limiting, test rapid multi-turn / structured tap-reply reconciliation edge cases, and optimize test & eval execution speed safely.

Steps:
1. Read `src/server/pipeline/rate-limit.ts`, `src/server/pipeline/reconcile.ts`, `src/app/api/analyze/route.ts`, `src/app/api/reconcile/route.ts`, `eval/run.ts`, and `vitest.config.ts`.
2. In `src/server/pipeline/rate-limit.ts`: add optional distributed sliding-window / fixed-window backing via native `fetch` when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set in server env, falling back safely and silently to the in-memory `Map` when unset or unreachable (zero new npm dependencies, zero IP logging). Cover both paths cleanly in `rate-limit.test.ts`.
3. In `src/server/pipeline/reconcile.ts` & `reconcile.test.ts`: add adversarial regression tests for:
   - structured tap-to-answer formatted lines contradicting a previously `user_set` slot (must flag Conflict and never overwrite `user_set`),
   - multi-point follow-up adding a new feature (`integrations`/`features`) alongside an existing confirmed scope slot.
4. In `eval/run.ts`: add safe timing summary (`durationMs` per suite, never printing request text or API keys) and test optional `--only <case-id>` flag cleanly in `eval/metrics.test.ts` or CLI without breaking `npm run eval` / `npm run eval:full` JSON output compatibility. Check if `vitest.config.ts` optimizations preserve 100% test isolation (revert immediately if any spy/mock leaks across files).
5. Run `npm run boundaries`, `npm run check`, and `npm run eval`, then update `docs/dev/progress/janardhan.md`.
```

### Phase 3 Master Prompt — Integration, Contract Checks, Progress Sync & Live Production Audit
```text
You are working on BriefReady (`d:\Brief-Ready`) as Team Lead Janardhan on an `integration/*` branch.

Goal (Round 3 — Phase 3): Fulfill open teammate handoff requests, integrate Round 3 branches, verify all automated & live production gates, and leave the repository release-ready.

Steps:
1. Read all `docs/dev/handoff/*.md` files for open requests addressed to `janardhan`. Implement any needed backwards-compatible contract additions in `src/contracts/` or shared composer/privacy tweaks cleanly.
2. Fetch `origin/main` and review/merge approved Round 3 branches via GitHub PRs using merge commits (no squash, never push directly to `main`, never `--no-verify`).
3. Run the complete verification suite after the final merge:
   - `npm run boundaries`
   - `npm run eval`
   - `npm run eval:full`
   - `npm run check` (`typecheck`, `vitest run`, `format:check`, `next build`)
   - `npm run e2e` (`Playwright`)
4. Run `npm run progress`, update `docs/dev/HANDOFF.md` and `docs/dev/handoff/janardhan.md` with exact verified Round 3 metrics, and smoke-test `https://brief-ready-akatsuki.vercel.app/` end-to-end (confirming Full LLM mode, Scope Baseline diff, Print/PDF export, Tap-to-Answer link, PII masking, and reply reconciliation).
```

---

## (iv) Debugging Help Notes, Fail Cases & PDF Priorities

### Common Fail Cases & How to Answer Agent / Teammate Questions
| Error / Agent Question | Root Cause & Exact Fix |
|---|---|
| **`Vitest` mock tests fail when testing `isolate: false`** | Several tests (`labeler.test.ts`, `route.test.ts`, `api.test.ts`) use `vi.spyOn` or module-level caches (`getLLMClient()` cached singleton, `hitsByIp` Map in `rate-limit.ts`). Never enable `isolate: false` unless tests clear module caches in `beforeEach`; default isolation is safer for reliability (`66s` is acceptable). |
| **Making `normalizeValue()` in `labeler.ts` broader causes `unsupportedConfirmedRate > 0`** | **Revert immediately.** Fuzzy matching like substring containment allows `value: "5 pages"` to match `normalized: "5_to_10_pages"`. Only normalize exact formatting equivalents (commas in numbers, underscores/spaces, `"usd"` vs `"$"` when numeric values match identically) — `D-3` explicitly requires caution over recall. |
| **Groq production route on Vercel still triggers `Rules-only fallback mode`** | Check Vercel project environment variables (`GROQ_API_KEY` set, and `GROQ_MODEL` either unset so default `"openai/gpt-oss-120b"` applies, or set to an active Groq model supporting strict `json_schema` + `reasoning_effort`). Check Vercel function logs for safe HTTP status (`401`, `404`, `429`, `400`). |
| **`next dev` modifies `AGENTS.md` automatically during local runs** | Next.js 16 CLI appends `<!-- BEGIN:nextjs-agent-rules -->` when `next dev` starts unless disabled (`next.config.ts`). Keep working tree clean by running `git checkout -- AGENTS.md` before commits (or check `next.config.ts` if adjusting dev flags). |
| **Teammate asks to relax `check-boundaries` or push straight to `main`** | Enforce `AGENTS.md`: only `integration/*` branches may span multiple owners; PRs always go through GitHub with merge commits (`no squash`, no `git push origin main`). Put shared contract types cleanly in `src/contracts/index.ts` as optional fields first so existing branches don't break mid-sprint. |
| **`verifyQuote` rejects a quote right around an unmasked `[EMAIL_1]` / `[NAME_1]` boundary** | Check offset shifting in `src/lib/privacy/mask.ts` (`unmaskResponse` & `unmaskReconcileResponse`). Tokens must remain exact whole tokens in masked text (`verifyQuote` runs on masked text on the server, then `unmaskResponse` restores original strings and shifts `start`/`end` back on the client). Test with `mask.test.ts`! |
| **Live `npm run eval:full` takes >60s or hits Groq TPM rate limit** | Run `eval/run.ts` with moderate concurrency or inspect per-case backoff; remember `npm run eval:full` skips retries only after `maxRetries: 2` (`client.ts`), and `npm run eval` (CI PR gate) stays fast and key-free in `rules_only` mode. |

### Priorities (Based on Updated Plan PDF)
- **Prioritize first:**
  1. Preserving all **10 Product Invariants** (`0%` unsupported `Confirmed`, zero server logging of request/reply text, client-first PII masking, template-only `"To be confirmed"`, no auto-send).
  2. Supporting Sameer, Teja, and Nikhil quickly on shared `contracts/`, pipeline normalization bugs, and multilingual classifier rules so nobody sits blocked.
  3. Keeping CI (`boundaries`, `check`, `eval`, `e2e`) and live Vercel `Full` LLM mode (`https://brief-ready-akatsuki.vercel.app/`) rock-solid before final Round 3 judging.
- **Do NOT waste time on:**
  - Server databases, login systems, or external SaaS integrations (`Section 10`: `"Integrations: none required, and none planned"`).
  - Rewriting already-clean UI components owned by Nikhil or LLM prompts owned by Sameer—flag issues cleanly in `docs/dev/handoff/` or integrate at Phase 3.
