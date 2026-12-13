# Phases
| Phase | Exit test | janardhan | sameer | nikhil | teja |
|---|---|---|---|---|---|
| 0 Setup | everyone runs `npm run check` | scaffold, repo, protection | Groq key | clone | clone |
| 1 Core | paste -> real ledger with verifier, no polish | stages 0,1,2,5,6, route, masker | stages 3,4 | three panes, highlights | 5 schemas, lexicon, corpus |
| 2 Full flow (Round 2) | end to end, deployed | composer, eval, rate limit, CI, deploy | question compiler | TipTap, edit, copy | question wording, gold set |
| 3 Reconcile | paste reply promotes items | reconcile + route | reply extractor | reply box, conflicts | reply test cases |
| 4 Reliability (Round 3) | metrics measured, users tested | eval, security | prompt tuning, latency | accessibility, e2e | sessions, report |

After each phase: integrate (docs/dev/MERGE_GUIDE.md), bug bash, fix on `<me>/fix-*`, then optimise.

## Bug report (put in your handoff Requests in docs/dev/handoff/<you>.md, addressed to the owner)
input, expected, actual, severity (critical / major / minor).
Fix order: invariant violations, crashes, wrong output, polish.
