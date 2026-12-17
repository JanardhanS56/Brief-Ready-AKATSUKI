# Tasks: Nikhil (`Frontend & UX Lead`) — Round 3

- **Owns:** `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/`, `src/lib/client/`, `e2e/`, `public/`, `playwright.config.ts` (per `ownership.json`)
- **Prior Rounds (1–2):** Phases 1–4 complete (`RequestInput`, `HighlightedRequest`, `LedgerPane`, `BriefEditorPane`, `ReplyReconcilePane`, `BriefHeader`, `BriefWorkspace`, TipTap `ProvenanceMark`, `draft-storage.ts`, `clipboard.ts`, `e2e/brief-flow.spec.ts`).
- **Rule:** Edit only your owned files plus `docs/dev/progress/nikhil.md` and `docs/dev/handoff/nikhil.md`. Never install packages (`package.json`) or edit `src/contracts/`, `src/server/`, `src/shared/`, or `src/app/api/` directly—request changes under `## Requests` in `docs/dev/handoff/nikhil.md`.

---

## (i) Simple Explanation & Team Coordination

### What You Are Building in Round 3
You own the **user-facing Round 3 upgrades** across two major deliverables:
1. **Round 3 Improvement #1 — Scope Baseline Lock, Bidirectional TipTap Sync, Full Persistence & Print-Ready PDF Sign-Off Export:**
   - Right now, typing even one word inside the **Draft Brief** box flips `editorModified = true` and freezes future Ledger updates, reloads lose manual TipTap prose edits and open reply conflicts, and the app only exports Markdown/plain text.
   - You will fix that cleanly: let users edit prose freely while Ledger/reply updates still patch their matching provenance spans cleanly, save everything (custom TipTap doc, open conflicts, and locked scope snapshots) in opt-in browser `localStorage`, let builders click **"Lock v1 Scope Baseline"** so any late client follow-up message shows a clear **"Changed / Added vs. v1 Baseline"** diff list, and add a clean **Download / Print Sign-Off PDF** flow directly in the browser.
2. **Round 3 Improvement #3 (Frontend UX) — Stateless Mobile Tap-to-Answer Client Clarification Link:**
   - Instead of only copying text blocks to clipboard, let builders copy a stateless URL (`https://.../#q=...`, hash-encoded purely in the browser so zero data ever touches server logs). When the client opens that link on their phone, they see clean tap chips (`A / B / C / Other / not sure yet`) for each question and tap **Generate Reply** to copy a structured reply (or return link) straight back into **Reconcile client reply**.

### Independence & Coordination Notes
- **You can build all 3 Phases immediately inside your own files with zero blockers!**
  - Using `#q=` URL hash routing inside `src/app/page.tsx` + browser `@media print` PDF export in `src/app/globals.css` means you do **not** need new routes outside `page.tsx`, backend APIs, `package.json` dependencies, or `src/contracts/` edits.
- **Coordinate with Sameer (`src/server/llm/`, `src/server/questions/`):**
  - Agree on the plain structured reply format emitted by your Tap-to-Answer client page (e.g., numbered lines `<Question Slot / Prompt>: <Selected option>`), so Sameer's `buildReplyClaimsPrompt()` in Phase 3 extracts 100% of tapped answers cleanly during `Reconcile client reply`.
- **Coordinate with Teja (`data/schemas/`, `docs/dev/user-testing/`):**
  - Teja is tightening schema `options` across all 7 templates so chips stay `<= 6` words for mobile screens (`TapAnswerView`).
  - Once your Tap-to-Answer link + PDF sign-off flow merges, notify Teja in `docs/dev/handoff/nikhil.md` so Teja can run the `5` live `P4.1` timed usability sessions (`paste → copy < 2 min`).
- **Coordinate with Janardhan (`src/contracts/`, `src/lib/privacy/`):**
  - Double-check that `#q=` link encoding runs **after** or **without** unmasked PII leaking into URL query strings (hash `#q=` never goes to HTTP servers, and avoid putting client emails/phones into the encoded question pack). If you ever need a shared schema change in `src/contracts/`, post a request in `docs/dev/handoff/nikhil.md`.

---

## (ii) Technical Description & Roadmap

### Owned Modules & Technical Constraints
- **UI Components:** `src/components/{BriefWorkspace,BriefEditorPane,BriefHeader,LedgerPane,ReplyReconcilePane,HighlightedRequest,RequestInput}.tsx` + new `ScopeBaselineDiff` / `TapAnswerView` / `PrintScopeSheet` components inside `src/components/`.
- **Client State & Helpers:** `src/lib/client/{tiptap-provenance,draft-storage,clipboard,ledger-state,highlights,counts,labels,api}.ts` + new `src/lib/client/baseline-diff.ts` & `src/lib/client/tap-link.ts` (+ matching `*.test.ts`).
- **Styling & Entry:** `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `e2e/brief-flow.spec.ts`.
- **Privacy & Accessibility Invariants (must stay green):**
  - `AGENTS.md` Invariant 6 & 7: **Zero server requests or logs** for `#q=` links or draft persistence; opt-in `localStorage` remains wrapped in `try/catch`.
  - `AGENTS.md` Invariant 9 & 10: Status uses text + icon (not colour alone), WCAG AA contrast, keyboard focusable controls, and nothing is sent to clients automatically.
  - Existing unit tests (`clipboard.test.ts`, `tiptap-provenance.test.ts`, `draft-storage.test.ts`, `BriefWorkspace.test.ts`) and `e2e/brief-flow.spec.ts` selectors/labels must keep passing (`data-testid="three-pane-workspace"`, `.tiptap-brief`, `Copy brief (Markdown)`, `Copy friendly questions`, `Save Builder decision`, `Revert ...`).

#### 3-Phase Roadmap
1. **Phase 1 — Slot-Aware Bidirectional TipTap Sync, Extended Draft Persistence & Scope Baseline Lock (`v1 Baseline` Diff)**
   - Upgrade `src/lib/client/tiptap-provenance.ts` with `syncLedgerItemsToDoc(doc, items)` so updating Ledger statuses (`Builder decision`, `Revert`, or `Reconcile`) updates matching `provenance` marks (`data-slot`) in-place inside TipTap without wiping custom edits the builder made elsewhere in the brief (keep explicit `Reset from ledger` button as full rebuild).
   - Extend `StoredDraftSchema` in `src/lib/client/draft-storage.ts` (preserving backwards-compatible loading of old `briefready.draft.v1` JSON via optional/default fields) to save optional `customBriefDoc` (`JSONContent | null`), open `conflicts`, and `baselineItems` (`LedgerItem[] | null`).
   - Add `src/lib/client/baseline-diff.ts` (`computeBaselineDiff(baseline, current)`) identifying `added` (settled post-baseline from `missing`), `modified` (`value` changed vs. baseline), and `reopened` slots; surface a **"Lock v1 Baseline"** button + collapsible **"Changes vs. v1 Baseline"** panel in `BriefWorkspace` / `BriefEditorPane`.
2. **Phase 2 — Browser-Only Print-Ready Client Sign-Off & Change-Order PDF Export**
   - Build a clean printable view component (`src/components/PrintScopeSheet.tsx`) + dedicated `@media print` stylesheet rules in `src/app/globals.css` matching the Navy/Slate corporate aesthetic (`#1A2B55`, `#1D2433`, crisp page margins, visible `"To be confirmed"` badges, `"Builder decision"` provenance notes, quote citations, delivery checklist, and v1 Baseline vs. Change-Order table when a baseline is locked—hiding interactive buttons/forms in `@media print`).
   - Add a **Download / Print PDF** action button alongside `Copy brief (Markdown)` in `BriefEditorPane.tsx` calling `window.print()`, and add unit/render tests covering `PrintScopeSheet` output with confirmed, `"To be confirmed"`, `Builder decision`, and baseline-diff items.
3. **Phase 3 — Stateless `#q=` Tap-to-Answer Client Clarification Flow & Full E2E Verification**
   - Implement UTF-8-safe client-side `#q=<base64url>` encode/decode helpers (`encodeTapLinkPayload` / `decodeTapLinkPayload` with strict Zod validation & size cap) in `src/lib/client/tap-link.ts`.
   - Build `src/components/TapAnswerView.tsx` (rendered cleanly when `page.tsx` detects `#q=` in `window.location.hash`, with a quick `"Back to workspace"` action): displays short plain-language MC options (`A / B / C / Other / not sure yet`) with `44px+` mobile touch targets, optional note input per question, and a **"Copy answers for builder"** button formatting clean `1. <Question>: <Choice>` lines (plus optional `#r=<base64url>` import snippet that `BriefWorkspace` can auto-paste into `ReplyReconcilePane`).
   - Add `Copy tap-to-answer link` button in `BriefEditorPane.tsx` (without breaking existing `Copy friendly questions`), add unit tests (`tap-link.test.ts`), and expand `e2e/brief-flow.spec.ts` covering Scope Baseline Lock/Diff, TipTap sync/persistence, and `#q=` mobile tap flow → reconciliation.

---

## (iii) Master Prompts (Phase by Phase)

Copy-paste **one phase prompt at a time** into your coding agent inside `d:\Brief-Ready`.

### Phase 1 Master Prompt — Bidirectional TipTap Sync, Extended Persistence & `v1` Scope Baseline Diff
```text
You are working on BriefReady (`d:\Brief-Ready`) as Nikhil (`ownership.json`: ONLY edit files under `src/components/`, `src/lib/client/`, `src/app/page.tsx`, `src/app/globals.css`, `e2e/`, `docs/dev/progress/nikhil.md`, and `docs/dev/handoff/nikhil.md`). Do NOT edit `package.json`, `src/contracts/`, `src/server/`, or `src/app/api/`.

Goal (Round 3 — Phase 1): Fix TipTap Ledger-freeze behavior with slot-aware provenance syncing, persist custom brief docs/conflicts/baselines in opt-in `localStorage`, and add a Scope Baseline Lock ("v1 Baseline") + Change-Order diff view.

Steps:
1. Read `AGENTS.md`, `src/lib/client/tiptap-provenance.ts`, `src/lib/client/draft-storage.ts`, `src/components/BriefEditorPane.tsx`, and `src/components/BriefWorkspace.tsx` (plus their `.test.ts` files).
2. In `src/lib/client/tiptap-provenance.ts`, add `syncLedgerItemsToDoc(currentDoc, items)` (preserving `ProvenanceMark`, `buildBriefDocument`, `briefDocToMarkdown` signatures) that updates matching slot spans (`provenance` mark `attrs.slot`) and checklist/status tokens cleanly without discarding custom edits the user typed outside those updated slots. Keep `Reset from ledger` for full template regeneration.
3. In `src/lib/client/draft-storage.ts`, extend `StoredDraftSchema` using `.optional()` / `.default(...)` (never break backwards compatibility with existing `draft-storage.test.ts` fixtures!) to store `customBriefDoc`, `conflicts`, and `baselineItems`. Keep all `localStorage` access wrapped in `try/catch`.
4. Add `src/lib/client/baseline-diff.ts` (`computeBaselineDiff(baselineItems, currentItems)`) returning `{ added, changed, reopened }` slot diffs with quotes/sources, and wire a **"Lock v1 Scope Baseline"** button + collapsible diff summary into `BriefWorkspace` / `BriefEditorPane` so reconciled replies show Day-1 vs. New Scope changes cleanly.
5. Add unit tests (`tiptap-provenance.test.ts`, `draft-storage.test.ts`, `baseline-diff.test.ts`, `BriefWorkspace.test.ts`), then run `npm run boundaries` and `npm run check`. Record progress in `docs/dev/progress/nikhil.md`.
```

### Phase 2 Master Prompt — Browser-Only Print-Ready Client Sign-Off & Change-Order PDF Export
```text
You are working on BriefReady (`d:\Brief-Ready`) as Nikhil (`ownership.json`: ONLY edit files under `src/components/`, `src/lib/client/`, `src/app/globals.css`, `docs/dev/progress/nikhil.md`, and `docs/dev/handoff/nikhil.md`). Do NOT add npm packages to `package.json`.

Goal (Round 3 — Phase 2): Add a client-facing print/PDF Sign-Off & Scope Diff sheet rendered natively in the browser (`window.print()` + `@media print` CSS).

Steps:
1. Read `src/app/globals.css`, `src/components/BriefEditorPane.tsx`, `src/components/BriefWorkspace.tsx`, and `src/shared/composer/index.ts` (read-only).
2. Create `src/components/PrintScopeSheet.tsx`: a print-dedicated clean layout (`hidden print:block` so screen workspace stays uncluttered) displaying:
   - Header (`BriefReady Scope & Sign-Off Summary`, detected project type, generated date),
   - Settled Scope & Specifications table (Confirmed client quotes, `Builder decision` overrides clearly labeled, `"To be confirmed"` open items highlighted with text + label),
   - Delivery Checklist,
   - `"Scope Changes Since v1 Baseline"` table whenever `baselineItems` is locked and diffs exist.
3. Add crisp `@media print` rules in `src/app/globals.css` (`@page { margin: 16mm; }`, clean page-break guards `break-inside: avoid` on cards/rows, hiding interactive navigation/textareas/buttons with `print:hidden`), and add a **Save / Print PDF** button in `BriefEditorPane.tsx` (without renaming `Copy brief (Markdown)`, `Copy plain text`, or `Copy friendly questions`).
4. Add component tests verifying `PrintScopeSheet` renders confirmed quotes, `Builder decision` tags, `"To be confirmed"` markers, and baseline change rows accurately. Run `npm run boundaries` and `npm run check`.
```

### Phase 3 Master Prompt — Stateless `#q=` Tap-to-Answer Client Clarification Flow & E2E Tests
```text
You are working on BriefReady (`d:\Brief-Ready`) as Nikhil (`ownership.json`: ONLY edit files under `src/lib/client/`, `src/components/`, `src/app/page.tsx`, `e2e/brief-flow.spec.ts`, `docs/dev/progress/nikhil.md`, and `docs/dev/handoff/nikhil.md`).

Goal (Round 3 — Phase 3): Build a stateless, zero-backend mobile Tap-to-Answer client link (`#q=<base64url>`) that renders interactive MC questions and exports clean reply text for `Reconcile client reply`, plus Playwright E2E coverage.

Steps:
1. Read `src/app/page.tsx`, `src/components/BriefEditorPane.tsx`, `src/components/ReplyReconcilePane.tsx`, `src/lib/client/clipboard.ts`, and `e2e/brief-flow.spec.ts`. Check `docs/dev/handoff/sameer.md` and `teja.md` for agreed reply line formatting and option conventions.
2. Create `src/lib/client/tap-link.ts`:
   - `encodeTapQuestions(questions, tone, projectType)` & `decodeTapQuestions(hashString)` validating strictly with `zod` (`max` safe payload size, handles invalid/corrupted `#q=` hashes gracefully with `null`), UTF-8 safe (`TextEncoder`/`TextDecoder` + base64url, no `btoa` Latin1 crash on emojis/non-ASCII!).
   - `formatTapAnswersAsReply(questions, selections, notes)` returning concise numbered lines (`1. <Slot or question>: <Chosen option><optional note>`) ready for `/api/reconcile`.
3. Create `src/components/TapAnswerView.tsx` and wire `#q=` hash detection in `src/app/page.tsx` (`useEffect` checking `window.location.hash`):
   - Accessible WCAG AA mobile-first cards (`min-h-[44px]` touch buttons, `role="radiogroup"`, automatic `"Other / not sure yet"` choice unless already present, optional 1-line clarification input), clear privacy header (nothing stored on server), **"Copy structured reply"** button (plus optional **"Open in Builder Workspace"** hash handoff `#r=` that pre-fills `ReplyReconcilePane`).
4. Add a `Copy tap-to-answer link` button in `BriefEditorPane.tsx` (preserving all existing buttons/labels tested in `e2e/brief-flow.spec.ts`).
5. Add unit tests (`src/lib/client/tap-link.test.ts` including malformed hashes and Unicode/emoji inputs) and extend `e2e/brief-flow.spec.ts` (keeping all existing mocked assertions green!) to test Baseline Lock + `#q=` Tap-to-Answer copy/import. Run `npm run boundaries`, `npm run check`, and `npm run e2e`.
```

---

## (iv) Debugging Help Notes, Fail Cases & PDF Priorities

### Common Fail Cases & How to Answer Agent Questions
| Error / Agent Question | Root Cause & Exact Fix |
|---|---|
| **Next.js SSR hydration mismatch when checking `window.location.hash` or `localStorage`** | Never read `window` or `localStorage` during initial SSR render in `src/app/page.tsx` or `BriefWorkspace.tsx`. Always initialize safely to default state and hydrate hash (`#q=`) or draft state inside `useEffect` after mount. |
| **`btoa()` throws `InvalidCharacterError` on Unicode/emoji/curly dashes (`—`) in questions** | Client requests and questions contain Unicode characters (`—`, ₹, emojis, French accents). Always encode/decode `#q=` using `TextEncoder` / `TextDecoder` converted to base64url bytes, never raw `btoa(str)`! |
| **Updating `StoredDraftSchema` breaks existing `draft-storage.test.ts`** | Existing tests pass v1 draft payloads without `customBriefDoc`, `conflicts`, or `baselineItems`. Mark new Zod fields `.optional()` (or `.default(...)`) so old stored drafts load seamlessly. |
| **Playwright `e2e/brief-flow.spec.ts` fails on button selector** | `e2e/brief-flow.spec.ts` queries exact labels: `"Copy brief (Markdown)"`, `"Copied Markdown ✓"`, `"Copy friendly questions"`, `"Copied message ✓"`, `"Save Builder decision"`, `"Revert Deadline to previous status"`. Keep those exact accessible names intact when adding new buttons (`Copy tap-to-answer link`, `Save / Print PDF`, `Lock v1 Scope Baseline`). |
| **`BriefEditorPane` TipTap `onUpdate` triggers infinite loop during `syncLedgerItemsToDoc`** | Always guard programmatic `editor.commands.setContent(...)` inside `syncingRef.current = true ... false` (existing pattern in `BriefEditorPane.tsx`), and skip resetting `editorModified` accidentally mid-sync. |
| **Agent asks whether to install `jspdf`, `html2canvas`, or `react-pdf`** | Do **NOT** install external PDF packages—`package.json` belongs to `janardhan`, and browser `@media print` CSS (`window.print()`) produces sharper selectable vector PDFs with zero bundle bloat and zero server data. |
| **`check-boundaries` rejects commit (`nikhil does not own ...`)** | You added a new Next.js route folder (e.g., `src/app/q/page.tsx` is outside `src/app/page.tsx` in `ownership.json`) or touched `src/contracts/`. Use hash routing (`/#q=...`) inside `src/app/page.tsx`, or ask `janardhan` in `docs/dev/handoff/nikhil.md`. |
| **Mocked tests fail on Clipboard API inside `jsdom` / headless Playwright** | Check existing `src/lib/client/clipboard.ts` (`copyTextToClipboard`) fallback—always call `copyTextToClipboard` rather than calling `navigator.clipboard.writeText` directly in components. |

### Priorities (Based on Updated Plan PDF)
- **Prioritize first:**
  1. Solving the live editor freeze (`syncLedgerItemsToDoc`), full `localStorage` draft + `v1 Baseline` diffing, and zero-dependency print PDF Sign-Off (`Improvement #1`).
  2. Crisp mobile tap-to-answer UX (`#q=` hash flow, `44px+` touch buttons, WCAG AA contrast, text + icon status markers per `Invariant 9` & `Section 11`) (`Improvement #3`).
  3. Preserving PII safety (`Invariant 6 & 7` — `#q=` stays in URL hash, zero server persistence) and keeping all `e2e/brief-flow.spec.ts` + Vitest suites green (`Section 12`).
- **Do NOT waste time on:**
  - User accounts, login screens, backend database storage, or automatic email/WhatsApp/Slack sending (`Invariant 6` & `Invariant 10` forbid automatic sending and server storage).
  - Editing LLM prompts (`sameer`), JSON schemas (`teja`), or pipeline verifiers (`janardhan`).
  - Adding third-party PDF or UI component libraries (`ownership.json` keeps deps minimal).
