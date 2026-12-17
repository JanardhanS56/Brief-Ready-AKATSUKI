# Tasks: Teja (`Research & Product Lead`) — Round 3

- **Owns:** `data/schemas/`, `data/lexicon/`, `data/corpus/`, `data/eval/`, `data/validate.test.ts`, `docs/dev/research/`, `docs/dev/user-testing/`, `docs/dev/demo/`, `docs/dev/report/`, `README.md` (per `ownership.json`)
- **Prior Rounds (1–2):** P1–P2.3 complete (`7` `version: 1` schemas, `52` corpus requests, `30`-request two-annotator study `κ = 0.6180`, `20` gold cases + `7` reply fixtures), `13` P2.4 interviews & `25` survey responses logged, `55`-term `v3` lexicon complete.
- **Rule:** Edit only your owned files plus `docs/dev/progress/teja.md` and `docs/dev/handoff/teja.md`. Never edit `src/` files directly—file requests under `## Requests` in `docs/dev/handoff/teja.md`.

---

## (i) Simple Explanation & Team Coordination

### What You Are Building in Round 3
You own the **real-world data, client-facing wording, benchmark expansion, and live usability proof** behind BriefReady's Round 3 improvements:
1. **Multilingual & Scope-Creep Benchmark Data (Feeding Improvement #1 & #2):** You will collect and label new real/consented **code-mixed / non-English** requests (such as Hinglish/regional-English client messages seen in interviews) and **multi-turn scope-change reply threads** (late client messages adding extra features after Day-1 sign-off). You will also add clean regional/conversational vague phrases to the lexicon so Sameer's AI prompts and Janardhan's pipeline can be measured honestly on `npm run eval:full`.
2. **Mobile Tap-to-Answer Question Copy & Schema Options (Feeding Improvement #3):** In Round 2, `13/13` interviewees backed `5–7` multiple-choice questions, especially if choices are ultra-short (`Simple / Fast` vs. `Custom / Longer` impact hints) and never trap clients in blank text boxes. You will make sure all `7` schemas (especially `branding`, `content`, `other`, and remaining open-text slots) have clear, mobile-friendly choice options ready for the tap-to-answer client flow.
3. **Live Usability Study (`P4.1`) & Final Round 3 Report (`P4.2`):** Run the `5` real timed usability tests (`paste → copy` time `< 2 min`, `% would send >= 70%`) on the live deployed app, optionally add `5` real survey responses (`R26`–`R30`) if collected, and compile the final measured before/after Round 3 report, demo script, and `README.md`.

### Independence & Coordination Notes
- **You can start Phase 1 and Phase 2 immediately with zero blockers** inside `data/` (`schemas/`, `lexicon/`, `corpus/`, `eval/`).
- **Wait / Coordinate with Sameer (`src/server/llm/`, `src/server/questions/`):**
  - Sameer depends on your **multilingual / code-mixed `data/eval/gold/` cases** (`021+`) and updated `data/lexicon/vague-terms.json` (`v4`) to benchmark Stage 2 of his work. Push those `data/` additions cleanly and notify him in `docs/dev/handoff/teja.md`.
  - After Sameer finishes prompt calibration, collect his measured before/after `npm run eval:full` numbers for `docs/dev/report/README.md`.
- **Wait / Coordinate with Nikhil (`src/components/`, `src/app/`) & Janardhan (`src/contracts/`, `src/server/pipeline/`):**
  - Your updated schema `question` / `options` wording feeds Nikhil's tap-to-answer UI and Sign-Off PDF layout; never invent extra JSON fields in `data/schemas/*.json` unless Janardhan adds them to `DecisionSchema` in `src/contracts/index.ts` first (otherwise `data/validate.test.ts` fails!).
  - Do **not** run your final `5` usability sessions (`P4.1`) until Round 3 code from Sameer, Nikhil, and Janardhan is merged and live on `https://brief-ready-akatsuki.vercel.app/` (you can prep participants and update `session-template.md` / `demo/README.md` beforehand).

---

## (ii) Technical Description & Roadmap

### Owned Files & Validation Constraints
- **Data schemas & validation:** `data/schemas/{website,landing_page,ecommerce,mobile_app,branding,content,other}.json`, `data/lexicon/vague-terms.json`, `data/validate.test.ts` (`DecisionSchema` and `Lexicon` from `@/contracts`).
- **Benchmarks & corpus:** `data/corpus/001..*.json`, `data/eval/gold/001..*.json`, `data/eval/replies/001..*.json`.
- **Testing & Round 3 reporting docs:** `docs/dev/user-testing/README.md`, `docs/dev/user-testing/sessions/session-P1..P5.md`, `docs/dev/research/p2.4-survey-responses.csv`, `docs/dev/report/README.md`, `docs/dev/demo/README.md`, `README.md`.
- **Contract compatibility checks (must stay green):**
  - Every `blocks` ID in `data/schemas/*.json` must exist in the same schema's `slots` (`data/validate.test.ts`).
  - Keep existing E2E-asserted wording unchanged—specifically `website.json` `deadline.question.friendly` must keep `"When do you need the site live?"` (`e2e/brief-flow.spec.ts` asserts this exact string).
  - Never add PII (`@`, phone numbers, personal URLs/names) in `data/corpus/`, `data/eval/`, or `docs/dev/user-testing/`.

#### 3-Phase Roadmap
1. **Phase 1 — Multilingual Corpus, Vague Lexicon (`v4`) & Thread/Edge Eval Fixtures**
   - Add `6–10` consented, PII-scrubbed multilingual & code-mixed corpus entries (`data/corpus/053..*.json`) covering Hinglish/regional-English and non-English phrasing, plus `4–6` labeled `GoldCase` files in `data/eval/gold/` (`021..*.json`, including code-mixed and already-tight cases) and `2–3` multi-turn scope-addition fixtures in `data/eval/replies/` (`008..*.json`).
   - Extend `data/lexicon/vague-terms.json` (`version: 4`) with validated conversational/code-mixed vague phrases observed in real requests without adding common neutral words (`"website"`, `"pages"`, `"budget"`) that break unit tests.
   - Verify `npx vitest run data/validate.test.ts src/server/pipeline/rules.test.ts eval/metrics.test.ts`.
2. **Phase 2 — Schema Option Completeness for Mobile Tap-to-Answer UX**
   - Audit all remaining empty `"options": []` slots across `branding.json`, `content.json`, `other.json`, `ecommerce.json`, `mobile_app.json`, and `landing_page.json` (`acceptance`, `budget`, `revisions`, `content_owner`, etc.).
   - Add crisp, non-jargon, `<= 6`-word choices with subtle scope trade-offs (without adding unsupported JSON keys to schemas and without modifying the E2E-locked `website.json` `deadline` text).
   - Keep `friendly` and `formal` phrasing strictly distinct across every slot (`0` identical pairs) and add unit assertions in `data/validate.test.ts` checking option conciseness / distinct tone pairs.
3. **Phase 3 — Live `P4.1` Usability Study (`5` Sessions), Updated Demo Script & Round 3 Report (`P4.2`)**
   - Run `5` timed real-user usability sessions (`P1`–`P5`) on the deployed Round 3 build following `docs/dev/user-testing/README.md` (`paste → copy` time `< 2 min`, `% would send >= 70%`) and fill `session-P1.md`..`session-P5.md` + the aggregate scorecard strictly with observed numbers (never invent ratings).
   - Optional: append `R26`–`R30` real responses in `docs/dev/research/p2.4-survey-responses.csv` and recompute exact `p2.4-summary.md` totals if 5 more responses are collected.
   - Update `docs/dev/report/README.md`, `docs/dev/demo/README.md`, and `README.md` with Round 2 → Round 3 before/after `eval:full` (`κ`, recall, `0%` unsupported Confirmed) and `P4.1` usability results.

---

## (iii) Master Prompts (Phase by Phase)

Copy-paste **one phase prompt at a time** into your coding agent inside `d:\Brief-Ready`.

### Phase 1 Master Prompt — Multilingual Corpus, `v4` Lexicon & Round 3 Eval Cases
```text
You are working on BriefReady (`d:\Brief-Ready`) as Teja (`ownership.json`: ONLY edit files under `data/corpus/`, `data/eval/`, `data/lexicon/`, `data/validate.test.ts`, `docs/dev/progress/teja.md`, and `docs/dev/handoff/teja.md`). Do NOT edit `src/`.

Goal (Round 3 — Phase 1): Expand BriefReady's datasets to test Round 3 multilingual/code-mixed extraction and multi-turn scope-change reconciliation cleanly.

Steps:
1. Read `AGENTS.md`, `data/corpus/README.md`, `data/lexicon/vague-terms.json`, `data/validate.test.ts`, and one sample file each from `data/eval/gold/` (`001-*.json`, `018-*.json`) and `data/eval/replies/` (`001-*.json`) to match exact Zod `GoldCase` schemas and PII-scrubbing rules (`[NAME]`, `[EMAIL]`, `[PHONE]`, `[URL]`).
2. Only add real/user-supplied anonymized requests to `data/corpus/` (or construct labeled edge-case fixtures in `data/eval/gold/021+` and `data/eval/replies/008+` following `data/eval/gold/016..020` conventions for code-mixed Hinglish, non-English, and scope-creep additions where a follow-up adds a new integration or deadline conflict). Never invent fake real-person job posts as `data/corpus/` if not real/consented.
3. Expand `data/lexicon/vague-terms.json` (`version: 4`) with validated conversational/code-mixed vague phrases that do NOT match common concrete nouns/units in `src/server/pipeline/rules.test.ts` or `labeler.test.ts` (e.g., verify `"Build a modern website quickly"` still only hits `modern` and `quickly`, and `"5 pages"`, `"May 20"`, `"$500"` remain untouched).
4. Run `npm run boundaries`, `npx vitest run data/validate.test.ts src/server/pipeline/rules.test.ts src/server/pipeline/labeler.test.ts eval/metrics.test.ts`, and `npm run eval`. Log your additions in `docs/dev/progress/teja.md` and notify Sameer + Janardhan in `docs/dev/handoff/teja.md`.
```

### Phase 2 Master Prompt — Tap-Ready Schema Options & Concise Trade-Off Choices
```text
You are working on BriefReady (`d:\Brief-Ready`) as Teja (`ownership.json`: ONLY edit files under `data/schemas/`, `data/validate.test.ts`, `docs/dev/progress/teja.md`, and `docs/dev/handoff/teja.md`).

Goal (Round 3 — Phase 2): Prepare all 7 Decision Schemas for fast mobile tap-to-answer client clarification without changing any Zod contract shapes (`DecisionSchema`).

Steps:
1. Read `data/schemas/*.json`, `src/contracts/index.ts` (read-only, inspect `SlotDef`), `e2e/brief-flow.spec.ts` (read-only), and `src/server/questions/compiler.test.ts` (read-only) to avoid breaking any asserted question text or JSON schema constraints.
2. Audit every slot across all 7 schemas (`website`, `landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`, `other`):
   - Fill empty `"options": []` arrays where helpful closed choices exist (e.g., `budget` tier bands, `acceptance` criteria in `ecommerce.json` / `mobile_app.json` / `branding.json` / `content.json` / `other.json`, `revisions` rounds) using `<= 6` plain-English words per option (no dev jargon). Leave `"options": []` only where truly free-form (e.g., custom reference URLs or `purpose` summary).
   - Keep `question.friendly` vs. `question.formal` 100% distinct (`0` identical pairs) and NEVER alter `"When do you need the site live?"` in `data/schemas/website.json`.
   - Keep `blocks` valid against same-file slot IDs (`data/validate.test.ts`).
3. Extend `data/validate.test.ts` to assert: (a) every slot has `question.friendly.trim() !== question.formal.trim()`, and (b) no schema option exceeds a reasonable length cap (e.g., `<= 60` chars) so mobile tap chips never wrap into paragraphs.
4. Run `npm run boundaries`, `npm run format:check` (run `npx prettier --write data/` if needed), `npm test`, and record completion in `docs/dev/progress/teja.md` and `docs/dev/handoff/teja.md` (notifying Nikhil).
```

### Phase 3 Master Prompt — Live Usability Study (`P4.1`), Report (`P4.2`) & README Finalization
```text
You are working on BriefReady (`d:\Brief-Ready`) as Teja (`ownership.json`: ONLY edit files under `docs/dev/user-testing/`, `docs/dev/research/`, `docs/dev/report/`, `docs/dev/demo/`, `README.md`, `docs/dev/progress/teja.md`, and `docs/dev/handoff/teja.md`).

Goal (Round 3 — Phase 3): Record verified P4.1 usability sessions (never fabricate sessions), update Round 3 before/after metrics across reports and README, and finalize the live demo script.

Steps:
1. Read `docs/dev/user-testing/README.md`, `docs/dev/user-testing/session-template.md`, `docs/dev/report/README.md`, `docs/dev/demo/README.md`, `docs/dev/handoff/*.md`, and `README.md`.
2. Populate `docs/dev/user-testing/sessions/session-P1.md`..`session-P5.md` and `docs/dev/user-testing/README.md` ONLY with real measured session logs supplied by the team/facilitator (keep any unrun sessions marked `[AWAITING INPUT]`—strictly zero invented participants, timings, or % ratings). Preserve existing `#L19-L24` anchor lines in `docs/dev/user-testing/README.md`.
3. Update `docs/dev/report/README.md` (`Measured Evaluation & Research Metrics`), `docs/dev/demo/README.md`, and `README.md` with Round 3's measured numbers:
   - latest before/after `npm run eval:full` metrics (`unsupportedConfirmedRate`, `missingRecall`, `κ`) provided by Sameer/Janardhan,
   - measured `P4.1` median `paste → copy` time and `% would send` (if collected),
   - updated test counts from `npm run check` (`Vitest` + `Playwright E2E`),
   - updated Round 3 capability highlights and honest remaining limits in `README.md`.
4. Run `npm run boundaries`, `npx prettier --check README.md docs/dev/report/README.md` (note `format:check` checks `src eval e2e scripts data`, check Markdown formatting manually/Prettier cleanly), and log completion in `docs/dev/progress/teja.md`.
```

---

## (iv) Debugging Help Notes, Fail Cases & PDF Priorities

### Common Fail Cases & How to Answer Agent Questions
| Error / Agent Question | Root Cause & Exact Fix |
|---|---|
| **`data/validate.test.ts` fails with Zod or `expect(ids).toContain(b)`** | Either you added an unapproved key to a schema slot (like `"impactHint"` when `SlotDef` in `src/contracts/index.ts` does not allow it) OR a slot's `blocks` references a typo'd/non-existent slot ID. Stick strictly to `SlotDef` keys (`id`, `label`, `criticality`, `blocks`, `mergeGroup`, `question`, `options`) unless Janardhan updates `src/contracts/index.ts`. |
| **`e2e/brief-flow.spec.ts` or `clipboard.test.ts` fails after editing `website.json`** | `e2e/brief-flow.spec.ts` checks `copiedQuestions` contains `"When do you need the site live?"`. Never rewrite that exact string; similarly never touch `src/contracts/fixtures/bakery.json` (owned by `janardhan`). |
| **`rules.test.ts` (`findVagueTerms`) or `labeler.test.ts` fails after editing `vague-terms.json`** | You added a word that matches inside `"Build a MODERN website QUICKLY without being modernized or asapish."` or `"Build a website for our bakery"`. Keep vague lexicon entries strictly qualitative modifiers/minimizers, never domain nouns (`website`, `app`, `store`, `bakery`). |
| **`eval/metrics.test.ts` fails on a new `GoldCase` file in `data/eval/gold/`** | Check `GoldCase` shape in `src/contracts/index.ts`: `expected` slots must match the project's actual `data/schemas/<projectType>.json` slot IDs, and every `confirmed` expectation should reflect verbatim request evidence. |
| **`check-boundaries` rejects commit (`teja does not own ...`)** | You ran `prettier --write .` globally or touched `src/`, `package.json`, or `docs/dev/team/`. Only stage files under `data/` and `docs/dev/{research,user-testing,demo,report}/` + `README.md`. Run `git diff --name-only` before committing. |
| **Agent asks whether to invent sample `P1`–`P5` usability timings to fill the scorecard** | **NEVER fabricate user data** (`Section 3` & `docs/dev/user-testing/README.md`: *"Only record real measured session timings and participant ratings. Never invent session data."*). Leave uncollected rows as `[AWAITING INPUT]` until real sessions run. |
| **Agent asks how `"Other / not sure yet"` gets added to options** | Do **not** append `"Other / not sure yet"` manually into every JSON schema `options` array—`formatQuestionsMessage()` in `src/lib/client/clipboard.ts` already appends `(d) Other / not sure yet` automatically unless an option already matches `/other|not sure/i`. |

### Priorities (Based on Updated Plan PDF)
- **Prioritize first:**
  1. Expanding `data/eval/gold/` and `data/lexicon/vague-terms.json` (`v4`) for code-mixed/multilingual cases and scope-creep replies—unblocks Sameer's `κ` calibration and Stage 2 verification cleanly (`Section 12`).
  2. Tight, non-jargon, `<= 6`-word `options` in `data/schemas/*.json` so mobile tap-to-answer selection takes `< 2 minutes` (`Section 3` & `Section 13.4`).
  3. Honest, measured-only documentation in `docs/dev/report/README.md`, `P4.1` usability logs, and `README.md` (`Section 11` & `Section 12`).
- **Do NOT waste time on:**
  - Editing React UI, TipTap, or API routes (owned by `nikhil` & `janardhan`).
  - Rewriting already-finished `data/annotations/{teja,janardhan}/`, `P2.4` `13` interviews, or `R1`–`R25` survey history.
  - Adding `src/` TypeScript helpers inside `data/` (`ownership.json`).
