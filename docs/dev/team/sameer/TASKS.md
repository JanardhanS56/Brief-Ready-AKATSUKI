# Tasks: Sameer (`AI Pipeline Lead`) — Round 3

- **Owns:** `src/server/llm/`, `src/server/questions/` (per `ownership.json`)
- **Prior Rounds (1–2):** Phases 1–4 complete (`GroqLLMClient`, `extractClaims`, `runProbe`, `computeSpread`, `extractReplyClaims`, `compileQuestions`, `PROMPT_VERSION = "1.2.1"`, full-mode `eval:full` passing with `0` crashes).
- **Rule:** Edit only your owned files plus `docs/dev/progress/sameer.md` and `docs/dev/handoff/sameer.md`. Request edits in `src/server/pipeline/`, `src/contracts/`, `data/`, or `src/components/` under `## Requests` in `docs/dev/handoff/sameer.md`.

---

## (i) Simple Explanation & Team Coordination

### What You Are Building in Round 3
You are upgrading BriefReady's **AI brain and question generator** (Improvement #2 from the Round 3 plan):
1. **Smarter Agreement (`κ` Calibration):** Right now on our `20`-case test set, BriefReady never hallucinates (`0%` false Confirmed) and catches `86.4%` of missing items, **but** its agreement with human reviewers is `κ = 0.3279` (compared to human–human `κ = 0.6180`). That means the AI is sometimes too hesitant—splitting Reader A and Reader B or normalizing wording differently so obvious facts get stuck in `Unclear` or `Missing`. Your job is to tune the prompts and reading rules so the AI aligns much closer to human judgment without ever guessing.
2. **Multilingual & Code-Mixed Understanding:** Clients do not always write pure textbook English—our corpus already includes a French post (`data/corpus/017-*.json`) and our interviews surfaced mixed Hindi/regional English (`"haan"`, `"eggless"`, Hinglish). You will upgrade the prompts so the AI copies the client's exact foreign/mixed quote verbatim while summarizing normalized readings in clean English so verification still works cleanly.
3. **Sharper Questions & Reply Handling:** Polish `compileQuestions()` so multi-choice trade-offs stay concise on mobile and support multi-turn follow-up/tap-answer replies cleanly.

### Independence & Coordination Notes
- **You can start Phase 1 and Phase 2 immediately with zero blockers** using existing files (`data/eval/gold/`, `data/eval/replies/`, `data/corpus/017-*.json`).
- **Wait / Coordinate with Teja:**
  - Teja will add new **multilingual / code-mixed test cases** in `data/eval/gold/` and regional vague phrases in `data/lexicon/vague-terms.json`. Start Phase 2 on existing gold/corpus files (`017`) and request Teja's new multilingual cases when ready for final benchmarking.
  - Teja also owns `docs/dev/report/README.md`—share your final before/after `npm run eval:full` numbers in `docs/dev/handoff/sameer.md` so Teja records them.
- **Coordinate with Janardhan (Lead):**
  - You cannot edit `src/server/pipeline/labeler.ts`, `src/server/pipeline/classifier.ts`, or `src/server/pipeline/verifier.ts`. If your eval audit shows a mismatch caused by deterministic normalization (`labelSlots`) or non-English classification (`classifyProject`), do **not** touch those files—log an exact fix request in `docs/dev/handoff/sameer.md`.
- **Coordinate with Nikhil:**
  - Only if Phase 3 adds optional metadata/rendering helpers to `Question`—check `src/contracts/index.ts` first; never change contract shapes without requesting Janardhan to update `src/contracts/`.

---

## (ii) Technical Description & Roadmap

### Target Metrics (Measured via `npm run eval:full`)
| Metric | Round 2 Baseline | Round 3 Target | Constraint |
|---|---|---|---|
| `unsupportedConfirmedRate` | `0%` (`0/20`) | **`0%` (strict invariant)** | Must remain `0` on every run |
| `missingRecall` | `86.4%` (`0.864`) | **`>= 85%` (maintain or improve)** | Never drop below `0.85` |
| Tool-vs-Gold Cohen's `κ` | `0.3279` | **`>= 0.45+` (toward human `0.6180`)** | Zero prompt-hardcoding to gold IDs |
| Crashes (`20+` gold cases) | `0` | **`0`** | Keep `timeoutMs: 25_000`, `maxTokens: 4096` |

### Owned Modules & Technical Roadmap
- **Owned files:**
  - `src/server/llm/client.ts` (`GroqLLMClient`, `toGroqStrictSchema`, `reasoning_effort`, timeouts/retries)
  - `src/server/llm/prompts.ts` (`PROMPT_VERSION`, `wrapRequestData`, `buildExtractClaimsPrompt`, `buildProbePrompt`, `buildReplyClaimsPrompt`)
  - `src/server/llm/extractor.ts` (`extractClaims`)
  - `src/server/llm/probe.ts` (`runProbe`, `computeSpread`)
  - `src/server/llm/reply-extractor.ts` (`extractReplyClaims`)
  - `src/server/questions/compiler.ts` (`compileQuestions`, `formatQuestionText`, `resolveOptions`)
  - Plus matching unit tests (`*.test.ts`) inside `src/server/llm/` and `src/server/questions/`.

#### 3-Phase Roadmap
1. **Phase 1 — Per-Slot Error Audit & `κ` Calibration**
   - Run baseline `npm run eval:full` and inspect per-case predictions vs. gold labels (`data/eval/gold/001..020.json`) across `extractor.ts` and `probe.ts`.
   - Identify recurring false-`Unclear` or false-`Missing` failure modes (e.g., Reader A/B using inconsistent `normalized` tokens like `"within_1_week"` vs. `"1_week"`, omitting explicit slot claims, or inventing minor scope divergence when the request states a concrete constraint).
   - Standardize canonical `normalized` unit conventions (dates, counts, currencies, yes/no booleans) inside `buildProbePrompt()` (`prompts.ts`), add lightweight deterministic normalization cleanup inside `probe.ts` (`slots` post-processing) without violating `D-3`, bump `PROMPT_VERSION`, and verify `κ` increases with `0%` unsupported Confirmed.
2. **Phase 2 — Multilingual & Code-Mixed Requirement Extraction**
   - Update `buildExtractClaimsPrompt()`, `buildProbePrompt()`, and `buildReplyClaimsPrompt()` in `src/server/llm/prompts.ts` to instruct the model explicitly on non-English & code-mixed inputs (e.g., French, Hinglish, regional-English):
     - Copy `quote` **strictly verbatim** in the request's original language/script (never translate `quote`, otherwise `verifyQuote()` rejects it!).
     - Output `value` and `normalized` in **concise standardized English** so `labelSlots()` compares Reader A/B uniformly and the English brief template stays coherent.
   - Add mocked unit tests in `extractor.test.ts`, `probe.test.ts`, and `reply-extractor.test.ts` covering code-mixed (Hinglish) and non-English (French/Spanish) inputs alongside prompt-injection delimiters (`wrapRequestData()`).
   - Run `npm run eval:full` (confirming case `018` / corpus `017` French improves cleanly) and file any deterministic classifier/lexicon requests for Janardhan or Teja.
3. **Phase 3 — Reply Extraction & Question Compiler Alignment + Final Benchmark**
   - Tune `buildReplyClaimsPrompt()` in `prompts.ts` and `extractReplyClaims()` for concise structured or multi-line client replies (e.g., `"1. B (CMS panel) 2. C (Other)"` from tap-to-answer replies or multi-point WhatsApp answers).
   - Refine `compileQuestions()` in `src/server/questions/compiler.ts` so option wording stays concise (`<= 6` words per option when derived from `readings.A/B`) and existing tests pass cleanly.
   - Run full regression checks (`npm run boundaries`, `npm run check`, `npm run eval`, `npm run eval:full`) and record final before/after numbers in `docs/dev/progress/sameer.md` and `docs/dev/handoff/sameer.md`.

---

## (iii) Master Prompts (Phase by Phase)

Copy-paste **one phase prompt at a time** into your coding agent inside `d:\Brief-Ready`.

### Phase 1 Master Prompt — Per-Slot Error Audit & `κ` Calibration
```text
You are working on BriefReady (`d:\Brief-Ready`) as Sameer (`ownership.json`: ONLY edit files under `src/server/llm/` and `src/server/questions/`, plus `docs/dev/progress/sameer.md` and `docs/dev/handoff/sameer.md`). Do NOT edit `src/server/pipeline/`, `src/contracts/`, `data/`, or `src/components/`.

Goal (Round 3 — Phase 1): Improve tool-vs-gold Cohen's κ on `npm run eval:full` (baseline `κ = 0.3279`, `unsupportedConfirmedRate = 0`, `missingRecall = 0.864`) toward human κ (`0.6180`) while keeping `unsupportedConfirmedRate` strictly at `0` and `missingRecall >= 0.85`.

Steps:
1. Read `AGENTS.md`, `docs/DECISIONS.md` (`D-1`..`D-5`), `src/server/llm/prompts.ts`, `src/server/llm/extractor.ts`, `src/server/llm/probe.ts`, and `eval/run.ts` (read-only).
2. Inspect per-slot disagreements using a temporary read-only diagnostic check (never commit scratch scripts into the repo) by running `npm run eval:full` against `data/eval/gold/` to see whether disagreements come from `extractClaims` misses, Reader A/B `normalized` formatting mismatches, or over-splitting explicit constraints.
3. Update `PROMPT_VERSION` (to `"1.3.0"`) and prompt rules in `src/server/llm/prompts.ts` (`buildExtractClaimsPrompt`, `buildProbePrompt`), plus clean post-parse canonical normalization of `normalized` strings in `src/server/llm/probe.ts` (if helpful, without altering `computeSpread` D-2 math or dropping null semantics).
4. Keep existing unit tests passing and add unit tests in `src/server/llm/probe.test.ts` / `extractor.test.ts` (mocked client only—never call Groq in unit tests).
5. Run `npm run boundaries`, `npm run check`, and `npm run eval:full`. Record the exact before/after metrics in `docs/dev/progress/sameer.md`. If any root cause requires changes in `src/server/pipeline/` or `data/`, add a clear row under `## Requests` in `docs/dev/handoff/sameer.md` instead of editing unowned files.
```

### Phase 2 Master Prompt — Multilingual & Code-Mixed Prompting Support
```text
You are working on BriefReady (`d:\Brief-Ready`) as Sameer (`ownership.json`: ONLY edit `src/server/llm/`, `src/server/questions/`, `docs/dev/progress/sameer.md`, and `docs/dev/handoff/sameer.md`). Never edit `src/server/pipeline/`, `data/`, or `src/contracts/`.

Goal (Round 3 — Phase 2): Upgrade claim extraction, Divergence Probe, and reply extraction to handle non-English and code-mixed (e.g., Hinglish / regional-English / French) client messages without breaking exact-quote verification (`D-1`) or `0%` unsupported Confirmed.

Steps:
1. Read `src/server/llm/prompts.ts`, `data/eval/gold/018-non-english.json`, and `src/server/pipeline/verifier.ts` (read-only) to confirm how `verifyQuote()` checks exact verbatim spans.
2. Update `buildExtractClaimsPrompt()`, `buildProbePrompt()`, and `buildReplyClaimsPrompt()` in `src/server/llm/prompts.ts` (bump `PROMPT_VERSION` to `"1.4.0"`) with strict bilingual rules:
   - ALWAYS copy `quote` verbatim in the exact original language/script and casing as it appears inside `<client_request>` (never translate `quote`).
   - Output `value` and `normalized` in standardized concise English so downstream Reader A/B comparison (`D-3`) and template briefs stay consistent.
   - Preserve `<client_request>` delimiter prompt-injection safeguards (`wrapRequestData()`).
3. Add deterministic mocked unit tests in `src/server/llm/extractor.test.ts`, `probe.test.ts`, and `reply-extractor.test.ts` covering:
   - a code-mixed Hinglish request with verbatim non-English/Hinglish quote + normalized English reading,
   - a non-English request (e.g., French matching `018-non-english`),
   - verifying `extractReplyClaims` extracts foreign/mixed quotes verbatim.
4. Run `npm run boundaries`, `npm run check`, and `npm run eval:full` (verify non-English gold case behavior and ensure `0` crashes & `0%` unsupported Confirmed). Request any non-English classifier/lexicon help in `docs/dev/handoff/sameer.md` if needed.
```

### Phase 3 Master Prompt — Reply Format Resilience, Question Compiler Polish & Final Eval
```text
You are working on BriefReady (`d:\Brief-Ready`) as Sameer (`ownership.json`: ONLY edit `src/server/llm/`, `src/server/questions/`, `docs/dev/progress/sameer.md`, and `docs/dev/handoff/sameer.md`).

Goal (Round 3 — Phase 3): Support compact multi-point / structured client replies in `reply-extractor.ts`, refine `compileQuestions()` option clarity in `src/server/questions/compiler.ts`, and verify end-to-end Round 3 LLM metrics.

Steps:
1. Read `src/server/llm/reply-extractor.ts`, `src/server/llm/prompts.ts` (`buildReplyClaimsPrompt`), `src/server/questions/compiler.ts`, and `src/server/questions/compiler.test.ts`. Also check `docs/dev/handoff/*.md` for any requests from Teja or Nikhil regarding question metadata or structured tap-reply strings.
2. Enhance `buildReplyClaimsPrompt()` (`PROMPT_VERSION` `"1.4.1"` if edited) so it reliably extracts claims from:
   - numbered multi-line client answers (e.g., `1) 5 pages  2) Budget ~25k  3) Need UPI`),
   - tap-selected option strings and contradicting follow-ups against already-confirmed/user_set slots.
3. In `src/server/questions/compiler.ts`:
   - Keep existing exported signatures and all current assertions in `compiler.test.ts` intact (including exact `options` array test assertions and `formatQuestionText` quoting behavior).
   - Ensure synthesized `readings.A/B` options in `resolveOptions()` stay concise and trimmed (avoid bloated paragraph options per P2.4 interview feedback) without mutating `slotDef.options` expected by tests.
4. Add unit tests in `src/server/llm/reply-extractor.test.ts` and `src/server/questions/compiler.test.ts`, then run `npm run boundaries`, `npm run check`, `npm run eval`, and `npm run eval:full`.
5. Summarize final Round 3 metrics (latency/crash count, `unsupportedConfirmedRate`, `missingRecall`, `κ` before vs. after) in `docs/dev/progress/sameer.md` and `docs/dev/handoff/sameer.md` so Teja can update `docs/dev/report/README.md`.
```

---

## (iv) Debugging Help Notes, Fail Cases & PDF Priorities

### Common Fail Cases & How to Answer Agent Questions
| Error / Agent Question | Root Cause & Exact Fix |
|---|---|
| **`400 json_validate_failed` or empty LLM response on `runProbe`** | Reasoning models (`openai/gpt-oss-120b` in `GROQ_MODEL`) exhausted `max_completion_tokens`. Keep `reasoning_effort: "low"` in `client.ts`, `maxTokens: 4096` in `probe.ts`, and never ask the prompt to count character offsets byte-by-byte (`prompts.ts` relies on `verifyQuote()` offset recovery `D-1`). |
| **`toGroqStrictSchema` schema rejection error from Groq** | Groq rejects JSON Schema keywords like `minLength`, `pattern`, `minimum`, `format`. Never add unsupported Zod refinements without checking `STRIPPED_JSON_SCHEMA_KEYS` in `src/server/llm/client.ts`. |
| **Multilingual claim gets dropped into `rejected` (`verifyQuote` fails)** | Model translated `quote` into English instead of copying the exact foreign/Hinglish substring. Fix `prompts.ts`: `quote` MUST stay verbatim in source script; only `value` and `normalized` translate to concise English. |
| **`κ` drops or `Confirmed` drops to `0` after editing `buildProbePrompt`** | Reader A and Reader B returned differently formatted `normalized` strings (`"5 pages"` vs `"5_pages"`) for the same meaning, failing `readersAgree()` in `labeler.ts` (`D-3`). Normalize casing/spacing/underscores cleanly or tighten examples in `buildProbePrompt()`. |
| **`npm run check` passes tests but `eval:full` crashes / falls back to `rules_only`** | Check `.env.local` has a valid `GROQ_API_KEY`; note `npm run eval` intentionally does **not** load `.env.local` (`rules_only`), whereas `npm run eval:full` loads `.env.local` via `--env-file-if-exists=.env.local`. Never log request/reply text when debugging failures (`AGENTS.md` Invariant 6). |
| **`check-boundaries` blocks your commit (`sameer does not own ...`)** | You edited a file outside `src/server/llm/` or `src/server/questions/` (for example `data/eval/gold/` or `src/server/pipeline/`). Revert the unowned edit and post a request in `docs/dev/handoff/sameer.md` (`janardhan` owns `pipeline/` & `contracts/`, `teja` owns `data/`). |
| **Agent asks whether to use effort threshold instead of exact `normalized` match (`D-3`)** | Refer to `docs/DECISIONS.md` (`D-3`): strict normalized match is active by default; **do not** relax it unless `eval:full` still has `unsupportedConfirmedRate === 0%` **and** Janardhan approves updating `labeler.ts`. |
| **Unit test fails in `compiler.test.ts` on exact `.options` equality** | `compiler.test.ts` asserts `expect(questions[0]?.options).toEqual(["1 week", "4 weeks"])`. Never append `"Other / not sure yet"` inside `compiler.ts` (that already lives in `src/lib/client/clipboard.ts`). |

### Priorities (Based on Updated Plan PDF)
- **Prioritize first:**
  1. Strict `0%` unsupported `Confirmed` (`Invariant 1` & `Section 12`)—never trade hallucination risk for higher `κ`.
  2. Closing tool `κ` (`0.3279` → toward human `0.6180`) while holding `missingRecall >= 85%` and `0` crashes (`Section 12` & `Section 14.1`).
  3. Preserving `<client_request>` prompt-injection safety (`Invariant 8`, `Section 11`) and English-normalized readings for multilingual quotes (`Section 9.2` stretch completion).
- **Do NOT waste time on:**
  - Token streaming (`D-4` explicitly forbids streaming with Groq strict `json_schema`).
  - Editing frontend UI components (`nikhil`), decision schemas/lexicon (`teja`), or pipeline code (`janardhan`).
  - Adding unrequested LLM dependencies or switching away from `groq-sdk` (`Section 10`).
