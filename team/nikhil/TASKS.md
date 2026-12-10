# Tasks: nikhil (Frontend and UX)
Owns: src/app/page.tsx, layout.tsx, globals.css, src/components, src/lib/client, e2e, public
Lead-owned file: report status in your progress file, do not tick boxes here.

## Phase 1: core
1. P1.1 `src/lib/client/api.ts`: maskPII -> POST /api/analyze -> validate -> unmaskResponse
2. P1.2 Input screen: textarea with 4000 cap, optional project type, privacy notice of what leaves the browser
3. P1.3 Three panes with header counts; stack on mobile
4. P1.4 Highlights from evidence offsets and vagueHits (handle overlaps); hover or focus on an item highlights its phrase
5. P1.5 Ledger cards: status text + icon + colour, quote, Reader A vs B

## Phase 2: full flow
1. P2.1 TipTap brief editor fed by composeBrief(), keeping provenance marks
2. P2.2 Edit, mark Builder decision, revert, dismiss question (use shared transitions)
3. P2.3 Copy brief (Markdown, plain) and questions (message, friendly or formal)
4. P2.4 Opt-in localStorage drafts, wrapped in try/catch

## Phase 3: reconciliation
1. P3.1 Paste-reply box, promoted items show reply quote, conflict list for user choice

## Phase 4: reliability
1. P4.1 Keyboard and screen-reader pass, WCAG AA contrast
2. P4.2 Playwright: paste -> ledger -> edit -> copy
3. P4.3 Loading, error and rules_only states
