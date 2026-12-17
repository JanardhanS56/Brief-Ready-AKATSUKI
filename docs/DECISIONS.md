# Decisions where the plan was ambiguous or hit a limit
| ID | Decision | Why |
|---|---|---|
| D-1 | Verifier tries the given offsets; if wrong but the quote exists exactly, code recomputes offsets. No exact span still means rejected. | LLM character offsets are unreliable. Plan 5.2 says "at the given offsets"; lead may revert to strict. |
| D-2 | spread = abs(effortA - effortB)/4. Unclear floor 0.25. Missing with no readings = 1. Priority normalised to 0-1. | Plan gives no scale; a zero spread would hide a vague item. |
| D-3 | A and B agree (and claim matches) only when normalised values match (NFKC/case, outer quotes/trailing punctuation, thousands commas, `.00`, dashes/underscores, and equivalent currency symbols/codes + shorthand; preserving numbers, ranges, units, and distinct currencies). The plan's effort threshold is added only if eval shows noise, with unsupported Confirmed still 0%. | Fail toward caution. |
| D-4 | No token streaming; return one JSON, show loading state. | Groq structured outputs do not support streaming. |
| D-5 | Score uses (1 + blocking) (Figure 6), not blocking (Figure 4). | Otherwise non-blocking slots score 0. |
| D-6 | Minimal rules_only fallback is in the MVP; richer offline mode stays stretch. | Plan 13.3 needs it; 9.1 lists the mode as stretch. |
| D-7 | Name masking is heuristic (greetings, sign-offs). State this in the UI privacy notice. | Reliable name detection needs NER. |
| D-8 | Progress and handoff are one file per member; `docs/dev/PROGRESS.md` is generated. | One shared file would conflict on nearly every merge. |
New decisions: request them in your handoff file; janardhan records them.
