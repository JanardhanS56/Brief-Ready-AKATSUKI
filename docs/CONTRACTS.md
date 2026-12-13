# Contracts
Code: `src/contracts/index.ts`. It is the only way members' work connects.

| Producer | Consumer | Types |
|---|---|---|
| teja (JSON) | janardhan, sameer | DecisionSchema, Lexicon |
| sameer | janardhan | RawClaim[], ProbeSlot[], Question[] |
| janardhan | nikhil | AnalyzeResponse, ReconcileResponse, Brief |

## Changing a contract
1. Requester adds a row in `docs/dev/handoff/<you>.md`: field, reason, who is affected.
2. janardhan makes it in a small `janardhan/chore-contract-*` PR, updates the fixture, merges first.
3. Everyone runs `npm run sync` and merges main.
Prefer adding fields over renaming or removing.
