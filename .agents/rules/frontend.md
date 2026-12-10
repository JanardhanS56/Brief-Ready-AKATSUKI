---
trigger: glob
globs: src/components/**,src/app/page.tsx,src/lib/client/**
---

- Three panes: original, ledger, brief. Hovering an item highlights its source span.
- Status = text + icon + colour. WCAG AA, keyboard usable, screen-reader labels on highlights.
- Types come from `@/contracts`. Never recompute labels in the UI.
- Render request text as text, never as HTML.
