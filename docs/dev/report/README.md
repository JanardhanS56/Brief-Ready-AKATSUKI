# Round reports (teja) — P4.2

> Report **only measured numbers**. Never invent, extrapolate, or fill unmeasured cells.

## 1. Problem & Corpus Grounding

BriefReady targets **silent assumptions** in informal client requests by separating _reading_ (LLM pointing at spans + Divergence Probe) from _deciding_ (deterministic Grounding Verifier + template composer).

- **Decision Schemas:** `7` `version: 1` schemas (`website`, `landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`, `other`) with `criticality`, `blocks`, `mergeGroup`, and distinct `friendly` / `formal` questions.
- **Vague-Term Lexicon:** `version: 3`, `54` terms extended from real corpus wording and `13` interviews (`style`, `scope`, `time`, `budget`).
- **Real Request Corpus:** `52` anonymized, consented public requests across all `7` project types (`website` 9, `landing_page` 8, `ecommerce` 8, `mobile_app` 8, `branding` 7, `content` 7, `other` 5 — including `1` non-English French request).

## 2. Measured Evaluation & Research Metrics

| Metric                                                                    | Target                               | Measured Result                                                                                                                   | Source / Scope                                                                                                                                   |
| ------------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Human–human agreement (P2.2)**                                          | Baseline for tool κ                  | **`298 / 399` (`74.69%`), Cohen's `κ = 0.6180`**                                                                                  | `30` corpus requests (`teja` vs `janardhan`); `94/101` disagreements are adjacent `unclear` boundary calls, `1/399` crossed `confirmed↔missing`. |
| **Unsupported Confirmed rate (rules-only CI)**                            | `0%`                                 | **`0%` (`0` unsupported)**                                                                                                        | `npm run eval` in `rules_only` mode on `20` `data/eval/gold/` cases (`0` crashes).                                                               |
| **Full-mode LLM eval (`unsupportedConfirmedRate`, `missingRecall`, `κ`)** | `0%` / `>= 85%` / close to human `κ` | **`0%` (`0` unsupported) / `86.4%` (`0.864`) / `κ = 0.3279`**                                                                     | `npm run eval:full` (`openai/gpt-oss-120b`, `reasoning_effort: "low"`, prompt `v1.2.1`) on `20` `data/eval/gold/` cases (`0` crashes).           |
| **Automated test suite**                                                  | Passing CI                           | **`36` Vitest files (`152` tests) + `2` Playwright E2E**                                                                          | `npm run check` & `npm run e2e` on `integration/lead-takeover-fixes`.                                                                            |
| **Usability: paste → copy time (P4.1)**                                   | `< 2 min`                            | `[AWAITING INPUT: docs/dev/user-testing/README.md#L19-L24 median paste->copy time]`                                               | See [docs/dev/user-testing/README.md](../user-testing/README.md).                                                                                |
| **Usability: question "would send" rate (P4.1)**                          | `>= 70%`                             | `[AWAITING INPUT: docs/dev/user-testing/README.md#L19-L24 overall % would send]`                                                  | See [docs/dev/user-testing/README.md](../user-testing/README.md).                                                                                |
| **Primary research (P2.4)**                                               | `8–10` interviews, `30+` survey      | **`13` interviews complete (`5` solo, `4` agencies, `4` student teams; `13/13` positive on `5–7` MC); survey `[AWAITING INPUT]`** | See [p2.4-interviews.md](../research/p2.4-interviews.md) & [p2.4-summary.md](../research/p2.4-summary.md).                                       |

## 3. Architecture, Privacy & AI Disclosure

- **Runtime model:** Groq-hosted LLM (`structured json_schema` output) for slot extraction, Divergence Probe (`Reader A` vs `Reader B`), and reply claim extraction.
- **Deterministic safeguards:** Browser PII masking (`maskPII` / `unmaskResponse` before/after API calls), stateless Next.js API routes with per-IP rate limiting (`20 req/min`) and `32 KiB` body cap, exact-span Grounding Verifier, template-only brief composition (`"To be confirmed"`), and MVP `rules_only` fallback when LLM is unavailable.
- **Libraries & AI coding disclosure:** Next.js, React, TypeScript, Tailwind CSS, TipTap (ProseMirror provenance), Zod, `chrono-node`, `groq-sdk`, Vitest, Playwright; AI coding assistance (Google Antigravity / Claude) disclosed in [README.md](../../../README.md).

## 4. Known Limitations & Roadmap

- **Awaiting live measurements:** `5` live usability sessions (`P4.1`) and the `30+` primary survey CSV (`P2.4`) remain `[AWAITING INPUT]` (`13` P2.4 interviews are complete). Full-mode `npm run eval:full` has been measured (`0` crashes, `0%` unsupported Confirmed, `86.4%` missing-slot recall, `κ = 0.3279` vs human `κ = 0.6180`).
- **Boundary ambiguity (`κ = 0.6180`):** Nearly all human disagreements (`94/101`) sit on `confirmed↔unclear` or `missing↔unclear` boundaries, motivating cautious fallback toward `unclear`.
- **Stretch goals (post-MVP):** Richer offline analysis beyond minimal `rules_only` fallback, mixed-language requests (Hindi/Kannada-English), and PDF export.
