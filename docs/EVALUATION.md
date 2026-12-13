# Evaluation (plan section 12)
| Metric | Target | Who |
|---|---|---|
| Unsupported Confirmed rate | 0% | janardhan (harness), teja (gold) |
| Missing-slot recall | >= 85% | same |
| Cohen's kappa, tool vs human | close to human-human | same |
| Question "would send" | >= 70% | teja (sessions) |
| Paste to copy time | < 2 min | teja (sessions) |
| Robustness: empty, very long, non-English, injection, complete | no crash | all |
`npm run eval` runs in CI (and logs a warning if `.env.local` exists locally while `GROQ_API_KEY` is unset); use `npm run eval:full` to load `.env.local` for full-mode evaluation. Crash errors log only safe error name/status/code metadata. Report only measured numbers.
