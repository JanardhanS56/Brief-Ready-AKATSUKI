# Git workflow
    npm run sync
    git switch main && git pull --ff-only
    git switch -c sameer/feat-probe
    # work, micro commits
    git commit -m "feat(probe): [major] add Reader A/B call"
    git push -u origin HEAD
    # finish
    git fetch && git merge origin/main
    npm run check && npm run boundaries
    # open PR; lead merges with a merge commit, then delete the branch

- Branch life: hours, not days. Merge small working slices.
- `main` always builds and runs.
- Merge, never rebase, pushed branches.
- Commit history of one member: `git log --author="<name>" --oneline`
- Critical changes: `git log --grep="\[critical\]" --oneline`
- Hooks install on `npm ci`. If missing: `git config core.hooksPath .githooks`
- Lead's own work also goes through a PR.
