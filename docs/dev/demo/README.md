# Demo script (teja) — 3-Minute Live Walkthrough

- **Live URL:** `https://brief-ready-akatsuki.vercel.app/`
- **Demo input:** `"Build a modern website quickly"` (plus a follow-up client reply for reconciliation)

---

## 0:00–0:45 — Paste, PII Masking & Three-Pane Workspace
- **Action:** Paste `"Build a modern website quickly"` and run analysis.
- **Say:** *"BriefReady never asks an AI 'what does the client want?'. Before sending anything, PII (emails, phones, URLs, greeting/sign-off names) is masked in the browser. Now look at the three panes:"*
  - **Left pane (Original Request):** *"Exact highlighted spans—green for confirmed facts, yellow for vague wording (`modern`, `quickly`)."*
  - **Centre pane (Decision Ledger):** *"Divergence Probe runs two faithful readings: Reader A (strictest) vs Reader B (broadest). Where they drift (`1 week vs 4 weeks`, `clean template vs custom design system`), the spread is visible instead of guessed."*
  - **Right pane (Draft Brief):** *"Template-only output. Only `Deliverable: website` is confirmed; every unresolved slot reads `To be confirmed`."*

## 0:45–1:30 — Grounding Verifier (Zero-Hallucination Guarantee)
- **Say:** *"Every LLM claim must pass a deterministic Grounding Verifier checking an exact span in the original text. If the quote isn't an exact match, or contains a vague term, or Readers A and B disagree, it cannot become `Confirmed`. That holds even against prompt-injection attempts."*

## 1:30–2:15 — Builder Decision, Tone Toggle & Prioritized Questions
- **Action:** Edit one unresolved slot as a `Builder decision` (and show revert), toggle `Friendly` ↔ `Formal`, and click **Copy questions**.
- **Say:** *"Any builder edit is clearly tagged `Builder decision` and reversible—never confused with client-confirmed facts. Questions are ranked by `criticality × spread × (1 + blocking)` and capped at 5–7 multiple-choice items clients can answer in seconds."*

## 2:15–3:00 — Client-Reply Reconciliation & Measured Evidence
- **Action:** Paste a client reply into the reconciliation box (e.g., answering deadline/pages while conflicting on an existing constraint).
- **Say:** *"When the client replies in chat, paste their message here: verified answers promote to `Confirmed (by client reply)` and conflicts are flagged without overwriting builder decisions."*
- **Close with verified numbers:**
  - `52` anonymized real requests across `7` `v1` schemas (`46` corpus-grounded vague terms).
  - `P2.2` human–human agreement on `30` requests (`399` slot pairs): **`74.69%` (`298/399`), Cohen's `κ = 0.6180`** (only `1/399` crossed `confirmed↔missing`).
  - `20` gold eval cases (including `5` edge cases): **`0` crashes, `0%` unsupported Confirmed rate** (`rules_only` CI eval).
  - `20` gold eval cases (`npm run eval:full` on `openai/gpt-oss-120b`): **`0` crashes, `0%` unsupported Confirmed rate, `86.4%` missing-slot recall (`0.864`), `κ = 0.3279`**.
  - `5` usability session timings: `[AWAITING INPUT: docs/dev/user-testing/README.md#L24 Aggregate timings & % would send]`.
