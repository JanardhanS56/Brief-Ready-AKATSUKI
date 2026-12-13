# Later prompts: janardhan

## Resume a session
Run /start. Tell me what changed on main, requests addressed to me, and my next unfinished task in team/janardhan/TASKS.md.

## Start next phase (set N = 2, 3 or 4)
Run /start. Confirm Phase N-1 is merged. Then do Phase N in team/janardhan/TASKS.md under the same rules as the master prompt.

## Test
Run /start. Test only my area against docs/PIPELINE.md, docs/FEATURES.md and the invariants in AGENTS.md. Include empty, very long, non-English, injection-style and complete requests where relevant. List bugs with severity. Fix nothing yet.

## Debug
Run /debug for this bug: <input, expected, actual>.

## Optimise
Run /start. Measure my area first (latency, tokens, render time or eval score). Propose the top 3 improvements. After I choose, change one at a time and report before and after.

## Merge conflict
Run /start. Merge origin/main into my branch. Resolve only files I own. For others, stop and report both versions.
