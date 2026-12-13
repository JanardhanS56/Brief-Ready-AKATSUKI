# Reply Reconciliation Eval Cases (P3.1 — teja)

Seven anonymized real request + client-reply pairs formatted as `GoldCase`-compatible fixtures (`{ id, projectType, text, labels }`) with Phase 3 reply fields (`slug`, `category`, `questionAsked`, `reply`, `expectedPromotedSlots`, `expectedConflictSlots`).

| #   | File                                         | Source anchor                                 | Category      | Promoted slots             | Conflict slots                              | Status |
| --- | -------------------------------------------- | --------------------------------------------- | ------------- | -------------------------- | ------------------------------------------- | ------ |
| 01  | `001-pph-logo-color.json`                    | `docs/dev/research/p3-reply-leads.md#L18-L21` | `partial`     | `visual_style`             | —                                           | Ready  |
| 02  | `002-pph-logo-budget.json`                   | `docs/dev/research/p3-reply-leads.md#L23-L26` | `partial`     | —                          | —                                           | Ready  |
| 03  | `003-gh-rchain-multilanguage.json`           | `docs/dev/research/p3-reply-leads.md#L28-L31` | `full`        | `features`, `integrations` | —                                           | Ready  |
| 04  | `004-gh-rchain-calendar.json`                | `docs/dev/research/p3-reply-leads.md#L33-L36` | `partial`     | `pages`, `integrations`    | —                                           | Ready  |
| 05  | `005-gh-rchain-mobile.json`                  | `docs/dev/research/p3-reply-leads.md#L38-L41` | `conflicting` | `backend_api`              | `deliverable`, `platforms`, `store_release` | Ready  |
| 06  | `006-gh-rchain-invoice.json`                 | `docs/dev/research/p3-reply-leads.md#L43-L46` | `off_topic`   | —                          | —                                           | Ready  |
| 07  | `007-reddit-freelancewriters-copy-2024.json` | `docs/dev/research/p3-reply-leads.md#L48-L51` | `conflicting` | —                          | `deliverable`, `budget`, `deadline`         | Ready  |
