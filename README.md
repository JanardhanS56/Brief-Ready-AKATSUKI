# BriefReady

**Turn vague client project requests into evidence-backed briefs — without silent assumptions.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-brief--ready--akatsuki.vercel.app-0f172a?style=flat-square)](https://brief-ready-akatsuki.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](./LICENSE)
[![Node >= 22](https://img.shields.io/badge/Node-%3E%3D22-334155?style=flat-square)](./package.json)

BriefReady never asks an AI _"what does the client want?"_. Instead, it separates **reading** from **deciding**: an LLM points at exact spans and proposes two faithful interpretations (strictest vs. broadest), while deterministic code verifies every quote, computes interpretation spread, assembles a template-only brief, and prioritizes short multiple-choice questions for the client.

> **Live App:** https://brief-ready-akatsuki.vercel.app

---

## Why BriefReady?

Freelancers, small agencies, and student teams routinely receive short, ambiguous requests such as `"Build a modern website quickly"`. Standard AI brief generators silently invent page counts, tech stacks, and timelines, turning guesses into text that looks like settled fact.

BriefReady prevents silent assumptions through three core mechanisms:

1. **Decision Schemas (7 Project Types)** — Versioned JSON schemas (`website`, `landing_page`, `ecommerce`, `mobile_app`, `branding`, `content`, `other`) define required decision slots, criticality weights, dependency links (`blocks`), `friendly`/`formal` question phrasing, and concise (`<= 6`-word) tap-ready options for closed choices.
2. **Grounding Verifier ("No quote, no Confirmed")** — Every extracted claim must map to an exact substring of the source text, contain no vague wording from the `82`-term `v4` lexicon, and match an agreed Probe reading before code labels it `Confirmed`. Ungrounded claims are rejected and logged.
3. **Divergence Probe (Reader A vs. Reader B)** — Measures ambiguity instead of guessing. Reader A captures the narrowest faithful scope and Reader B captures the widest faithful scope; when they diverge, the slot stays `Unclear` with visible A/B spread that directly drives question ranking and answer choices.

---

## Key Features

- **Three-Pane Interactive Workspace**
  - **Original Request:** Live green (`Confirmed`) and amber (`Unclear` / vague) span highlighting synchronized on hover and keyboard focus.
  - **Decision Ledger:** Slot-by-slot status (`Confirmed`, `Unclear`, `Missing`, `Builder decision`), exact cited quotes, Reader A/B readings with spread %, inline **Builder decision** edits with one-click revert, and collapsible rejected-claims audit log.
  - **Draft Brief (TipTap):** Editable ProseMirror brief with per-slot provenance marks, template-enforced `"To be confirmed"` placeholders for unsettled fields, automatic delivery checklist, and Markdown / plain-text export.
- **Prioritized Client Questions** — Scores open slots by `criticality × spread × (1 + blocking)`, merges related slots via `mergeGroup`, caps at the top `5–7` questions (`Must ask` / `Nice to ask`), toggles `Friendly` vs. `Formal` tone, and copies ready-to-send messages.
- **Client-Reply Reconciliation** — Paste a client's follow-up reply to verify new answers (`Confirmed (by client reply)` with reply quote provenance) and surface contradictions without silently overwriting `Confirmed` or `Builder decision` items.
- **Privacy-First & Stateless**
  - Emails, URLs, phone numbers, and heuristic greeting/sign-off names are masked in the browser before leaving the client and restored locally on return (`src/lib/privacy/mask.ts`).
  - Zero server-side storage or logging of request/reply text; optional opt-in `localStorage` draft persistence stays on the user's device.
  - Route-namespaced per-IP rate limiting (`20 req/min`, optional Upstash Redis REST with in-memory fallback), payload byte caps, strict Zod validation, and automatic `rules_only` fallback when offline or unconfigured.

---

## Architecture

[![Architecture diagram of tejareddy-123-la/brief-ready-akatsuki](https://gitdiagram.com/tejareddy-123-la/brief-ready-akatsuki/diagram.png)](https://gitdiagram.com/tejareddy-123-la/brief-ready-akatsuki?utm_source=readme&utm_medium=picture)

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · TipTap · Zod · `chrono-node` · Groq SDK (`openai/gpt-oss-120b` structured JSON output) · Vitest · Playwright

For detailed technical specifications, see:

- [Architecture Overview](./docs/ARCHITECTURE.md)
- [System Design & Failure Modes](./docs/SYSTEM_DESIGN.md)
- [Analysis Pipeline & Labelling Flowchart](./docs/PIPELINE.md)
- [Data Flow & State Transitions](./docs/DATA_FLOW.md)
- [Shared Contracts](./docs/CONTRACTS.md) · [Design Decisions](./docs/DECISIONS.md)

---

## Measured Evaluation

Measured on the repository's `25`-case gold benchmark (`data/eval/gold/`, spanning `7` project types plus edge cases for empty-ish, very long, French, Spanish, Hinglish, Devanagari Hindi+English, prompt-injection, and complete requests), `10` reply reconciliation fixtures (`data/eval/replies/`), and `30`-request human annotation study:

| Benchmark                                          | Result                                                   | Scope                                                                                                                 |
| -------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Unsupported Confirmed rate (full LLM, Round 2)** | **`0%` (`0` unsupported)**                               | `npm run eval:full` (`20` gold cases, `0` crashes, `openai/gpt-oss-120b`; `25`-case Round 3 run pending)              |
| **Missing-slot recall (full LLM, Round 2)**        | **`86.4%` (`0.864`)**                                    | `npm run eval:full` (`20` gold cases, target `>= 85%`)                                                                |
| **Tool vs. gold Cohen's κ (full LLM, Round 2)**    | **`0.3279`**                                             | `npm run eval:full` (`20` gold cases)                                                                                 |
| **Unsupported Confirmed rate (`rules_only` CI)**   | **`0%` (`0` unsupported)**                               | `npm run eval` (`25` gold cases, `0` crashes)                                                                         |
| **Human–human annotation agreement**               | **`74.69%` (`298/399`), `κ = 0.6180`**                   | `30` corpus requests independently labeled across `7` schemas                                                         |
| **Primary interviews (P2.4)**                      | **`13/13` positive on `5–7` MC**                         | `5` solo freelancers, `4` agencies, `4` student teams ([summary](./docs/dev/research/p2.4-summary.md))                |
| **Practitioner survey (P2.4)**                     | **`50%–100%` vague (`80%` median)**                      | `25` responses (`22` numeric + `3/3` "always"; `25/30+` target, [CSV](./docs/dev/research/p2.4-survey-responses.csv)) |
| **Automated test suite**                           | **`37` Vitest files (`205` tests) + `2` Playwright E2E** | `npm run check` & `e2e/brief-flow.spec.ts`                                                                            |

### Current Scope & Limitations

- **Export & editor sync:** The Draft Brief exports as **Markdown** and **plain text** only (no PDF/DOCX export yet). Typing manual free-form edits inside the TipTap editor pauses automatic updates from the Decision Ledger until `Reset from ledger` is clicked, and those custom TipTap prose edits (along with unresolved reply conflict banners) are not persisted across reloads by the opt-in `localStorage` draft toggle.
- **Language coverage:** Request classification (`classifier.ts`) includes English plus weighted French, Spanish, and Hinglish keyword cues, the `82`-term `v4` vague lexicon covers English, Hinglish, French, and Spanish phrasing, and LLM extraction/probe prompts (`v1.4.1`) preserve verbatim multilingual quotes. Other languages or unrecognized phrasing fall back to the generic `other` schema unless overridden manually, and full `25`-case `eval:full` metrics on the new multilingual edge cases are pending.
- **Fallback & privacy boundaries:** When `GROQ_API_KEY` is unavailable or Groq fails, `/api/analyze` switches to deterministic `rules_only` mode (showing vague terms and schema questions, without semantic slot confirmation or reply extraction). Client-side PII masking handles emails, URLs, and phones deterministically, while person names rely on greeting/sign-off heuristics rather than full NER (`D-7`).
- **Rate limiting & human testing:** The `20 req/min` per-IP limit uses optional Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) with best-effort in-memory fallback when unconfigured. Timed `5`-session live website usability benchmarks (`P4.1`) remain open (`[AWAITING INPUT]`).

---

## Quick Start

### Prerequisites

- **Node.js** `>= 22` and `npm`
- Optional: a [Groq](https://console.groq.com/) API key for full LLM extraction and Divergence Probe analysis (without a key, the app runs safely in deterministic `rules_only` mode)

### Run Locally

```bash
git clone https://github.com/Tejareddy-123-la/Brief-Ready-AKATSUKI.git
cd Brief-Ready-AKATSUKI
npm ci
cp .env.example .env.local   # Optional: set GROQ_API_KEY (and GROQ_MODEL)
npm run dev
```

Open http://localhost:3000 in your browser.

### Available Scripts

| Script               | Purpose                                                                |
| -------------------- | ---------------------------------------------------------------------- |
| `npm run dev`        | Start local Next.js development server                                 |
| `npm run build`      | Build production Next.js bundle                                        |
| `npm run check`      | Run `typecheck`, `vitest run`, `prettier --check`, and `next build`    |
| `npm run eval`       | Run `25`-case evaluation harness (`rules_only` without `GROQ_API_KEY`) |
| `npm run eval:full`  | Run `25`-case evaluation harness loading `.env.local`                  |
| `npm run e2e`        | Run Playwright end-to-end tests                                        |
| `npm run boundaries` | Verify ownership boundaries in `ownership.json`                        |

---

## Repository Structure

```text
.
├── src/
│   ├── app/              # Next.js App Router pages and stateless API routes (/api/analyze, /api/reconcile)
│   ├── components/       # Three-pane workspace UI (HighlightedRequest, LedgerPane, BriefEditorPane, ReplyReconcilePane)
│   ├── contracts/        # Shared Zod schemas, types, and sample fixture
│   ├── lib/
│   │   ├── client/       # API client, TipTap provenance, draft storage, highlights, ledger state
│   │   └── privacy/      # Browser-side PII masking/unmasking and offset round-tripping
│   ├── server/
│   │   ├── llm/          # Groq structured-output client, prompts, extractors, and Divergence Probe
│   │   ├── pipeline/     # Segmenter, vague/entity rules, classifier, Grounding Verifier, labeler, reconcile, rate-limit
│   │   └── questions/    # Priority question compiler
│   └── shared/           # Template brief composer, state transitions, schema/lexicon loaders
├── data/                 # 7 decision schemas, 82-term v4 lexicon, 52 anonymized requests, annotations, 25 gold & 10 reply eval cases
├── eval/                 # Evaluation metrics (unsupported Confirmed, recall, Cohen's κ) and runner
├── e2e/                  # Playwright end-to-end test suite
├── docs/                 # Product architecture, pipeline, contracts, decisions, and plan PDF
│   └── dev/              # Consolidated team workflow, handoffs, progress logs, tasks, research & reports
├── scripts/              # Repo boundary, sync, and progress board utilities
├── CONTRIBUTING.md       # Contribution guidelines
├── CODE_OF_CONDUCT.md    # Contributor Covenant v2.1
├── SECURITY.md           # Privacy model & vulnerability reporting policy
└── LICENSE               # MIT License
```

---

## Contributing, Security & License

- **Contributing:** See [CONTRIBUTING.md](./CONTRIBUTING.md) and our [Code of Conduct](./CODE_OF_CONDUCT.md).
- **Security & Privacy:** See [SECURITY.md](./SECURITY.md) for browser PII masking guarantees and vulnerability reporting.
- **Team & Build Archive:** Internal engineering workflows, task lists, handoffs, research notes, and evaluation reports are archived under [docs/dev/](./docs/dev/README.md).
- **License:** Released under the [MIT License](./LICENSE).

### AI & Runtime Disclosure

- **Runtime model:** Groq-hosted LLM (`openai/gpt-oss-120b` default, configurable via `GROQ_MODEL`) behind strict `json_schema` output validation and deterministic code verification.
- **Libraries:** Next.js, React, TypeScript, Tailwind CSS, TipTap (ProseMirror), Zod, `chrono-node`, `groq-sdk`, Vitest, and Playwright (see [package.json](./package.json)).
- **Development assistance:** Built by Team AKATSUKI (`Janardhan S`, `Sameer S`, `Nikhil Sk`, `Teja L A`) with AI coding assistance (Google Antigravity; initial plan formatting and scaffold generation assisted by Claude).
