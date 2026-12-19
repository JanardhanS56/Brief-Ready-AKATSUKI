# Demo script (teja) — 3-Minute Live Walkthrough

- **Live URL:** `https://brief-ready-akatsuki.vercel.app/`
- **Demo input:** `"Build a modern website quickly"` (plus a follow-up client reply for reconciliation)

---

## 0:00–0:45 — Paste, PII Masking & Tabbed Review Workspace

- **Action:** Paste `"Build a modern website quickly"` (or click **Try sample request**) and click **Analyze request**.
- **Say:** _"BriefReady never asks an AI 'what does the client want?'. Before sending anything, PII (emails, phones, URLs, greeting/sign-off names) is masked in the browser. Now look at the Review workspace:"_
  - **Original Request:** _"Exact highlighted spans—green for confirmed facts, amber for vague wording (`modern`, `quickly`)."_
  - **Decision Ledger:** _"Divergence Probe runs two faithful readings: Reader A (strictest) vs Reader B (broadest). Where they drift (`1 week vs 4 weeks`, `clean template vs custom design system`), the spread is visible instead of guessed."_
  - **Draft Brief:** _"Template-only output. Only `Deliverable: website` is confirmed; every unresolved slot reads `To be confirmed`."_

## 0:45–1:30 — Grounding Verifier (Zero-Hallucination Guarantee)

- **Say:** _"Every LLM claim must pass a deterministic Grounding Verifier checking an exact span in the original text. If the quote isn't an exact match, or contains a vague term, or Readers A and B disagree, it cannot become `Confirmed`. That holds even against prompt-injection attempts."_

## 1:30–2:15 — Builder Decision, Tone Toggle & Prioritized Questions

- **Action:** Edit one unresolved slot as a `Builder decision` (and show one-click revert), switch to the **Client questions** tab, toggle `Friendly` ↔ `Formal`, and click **Copy friendly questions**.
- **Say:** _"Any builder edit is clearly tagged `Builder decision` and reversible—never confused with client-confirmed facts. Questions are ranked by `criticality × spread × (1 + blocking)`, capped at 5–7 short multiple-choice items with tap-ready options across all 7 project types."_

## 2:15–3:00 — Client-Reply Reconciliation & Measured Evidence

- **Action:** Switch to the **Client reply** tab, paste a follow-up reply (e.g., answering pages/budget while conflicting on an existing constraint), and click **Reconcile reply**.
- **Say:** _"When the client replies in chat, paste their message here: verified answers promote to `Confirmed (by client reply)` and conflicts are flagged without overwriting builder decisions."_
- **Close with verified numbers:**
  - `52` anonymized real requests across `7` `v1` schemas (`82`-term `v4` lexicon covering English, Hinglish, French, and Spanish).
  - `P2.2` human–human agreement on `30` requests (`399` slot pairs): **`74.69%` (`298/399`), Cohen's `κ = 0.6180`** (only `1/399` crossed `confirmed↔missing`).
  - `25` gold eval cases (`001..025`, including French, Spanish, Hinglish, and Devanagari Hindi+English): **`0` crashes, `0%` unsupported Confirmed rate** (`rules_only` CI eval).
  - `20`-case Round 2 baseline (`npm run eval:full` on `openai/gpt-oss-120b`): **`0` crashes, `0%` unsupported Confirmed rate, `86.4%` missing-slot recall (`0.864`), `κ = 0.3279`** (`25`-case Round 3 `eval:full` pending clean run).
  - `10` reply reconciliation fixtures (`001..010`) and **`37` Vitest files (`205` tests) + `2` Playwright E2E specs** passing CI checks.
  - `5` usability session timings: `[AWAITING INPUT: docs/dev/user-testing/README.md#L24 Aggregate timings & % would send]`.
