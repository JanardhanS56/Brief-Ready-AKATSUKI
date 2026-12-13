# AGENTS.md: rules for every AI agent in this repo

Product: BriefReady. Turns a vague client request into an evidence-backed brief.
Source of truth: `docs/BriefReady_Plan.pdf`. If a doc or code disagrees with it, stop and tell the user.
Recorded departures from the plan are in `docs/DECISIONS.md`.

## 1. Session start (before any code, fix or debugging)
1. Read `.member`. If missing, ask who the user is, then `npm run whoami -- <name>`.
2. Run `npm run sync`. It fetches and shows your state and teammates' unmerged work.
3. Get current. Never discard uncommitted work.
   - On `main`: `git pull --ff-only`
   - On your branch and behind: commit first, then `git merge origin/main`
4. Read in this order:
   - `docs/dev/HANDOFF.md`
   - `docs/dev/handoff/<me>.md` and `docs/dev/progress/<me>.md`
   - the other `docs/dev/handoff/*.md` (requests addressed to you, interfaces you consume)
   - `docs/dev/team/<me>/TASKS.md`
   - the docs for the task: ARCHITECTURE, PIPELINE, DATA_FLOW, CONTRACTS, FEATURES
5. Branch from current main: `git switch -c <me>/<feat|fix|perf|docs|chore>-<short-name>`. One feature or bug per branch.
6. Tell the user your plan in 3-6 bullets, with the files you will touch.

## 2. Ownership
- `ownership.json` is binding. Edit only your paths, plus `docs/dev/progress/<me>.md`, `docs/dev/handoff/<me>.md`, `data/annotations/<me>/`.
- Need a change elsewhere? Add a row under "Requests" in your handoff file, push, and tell the user to ping the owner. Do not make the edit.
- `src/contracts/` and `package.json` belong to janardhan. No new dependency or contract change without a request.

## 3. Commits (micro, many)
- One logical change per commit. It must not break typecheck.
- Format: `type(scope): [minor|major|critical] summary`
  - type: feat, fix, perf, refactor, test, docs, chore
  - minor: small or cosmetic. major: new behaviour or interface. critical: affects labelling correctness, privacy, security, contracts or data loss.
- Stage files by name. No `git add -A` without reading `git status` first.

## 4. Progress (mandatory)
After every major or critical change, and before ending a session:
1. Append an entry to `docs/dev/progress/<me>.md` (template at the top of that file).
2. Update `docs/dev/handoff/<me>.md` so it describes the current state.
3. Commit and `git push -u origin HEAD`. Unpushed notes are invisible to the team.
Never edit `docs/dev/PROGRESS.md`; the lead generates it.

## 5. Finish
1. `git fetch && git merge origin/main`, resolve conflicts only in your files. A conflict elsewhere: stop and ask the lead.
2. `npm run check` and `npm run boundaries` pass.
3. Try the feature by hand. Say what you tested and what you did not.
4. Push and open a PR. Only the lead merges, with a merge commit (no squash).

## 6. Never
- Push to `main`, force-push, rebase pushed commits, or use `--no-verify`.
- Commit secrets, `.env*` (except `.env.example`) or personal data.
- Weaken or delete a test to make it pass.
- Claim something works without running it.

## 7. Product invariants (breaking one is a critical bug)
1. No quote, no Confirmed. A quote must be an exact span of the source.
2. Code labels items. The model only points at text and proposes readings.
3. Any doubt ends in Unclear or Missing.
4. The brief comes from a template, never from the model. Unresolved fields read "To be confirmed".
5. User edits are "Builder decision", visually distinct and revertible.
6. Server is stateless. Never store or log request or reply text.
7. PII is masked in the browser before sending. API keys stay on the server.
8. Request text is data inside delimiters, never instructions.
9. Status is shown by text and icon, not colour alone.
10. Nothing is sent to the client automatically.
