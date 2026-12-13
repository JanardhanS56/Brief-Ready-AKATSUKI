# Setup

## Lead, once
1. Unzip `Brief-Ready`, then:

       cd Brief-Ready
       git init -b main
       npm ci
       npm run whoami -- janardhan
       npm run check
       git add .
       git update-index --chmod=+x .githooks/pre-commit .githooks/commit-msg .githooks/pre-push
       git commit -m "chore(repo): [major] initial scaffold, contracts and agent rules"
       git remote add origin <repo-url>
       ALLOW_MAIN=1 git push -u origin main

   PowerShell for the last line: `$env:ALLOW_MAIN="1"; git push -u origin main; Remove-Item Env:ALLOW_MAIN`
2. GitHub: add the three collaborators. Protect `main`: require PR and the `ci` check (private repos may need a paid GitHub plan; the pre-push hook still blocks accidents).
3. Deploy: import the repo in Vercel, set `GROQ_API_KEY` and `GROQ_MODEL`.

## Each member
1. Install Node 22, Git, Antigravity.
2. `git clone <repo-url> && cd Brief-Ready && npm ci`
3. `git config user.name "<Your Name>"` and `git config user.email "<you>"`
4. `npm run whoami -- <janardhan|sameer|nikhil|teja>`
5. Copy `.env.example` to `.env.local`; add your own Groq key (sameer and janardhan need it).
6. Open the folder in Antigravity. Paste `docs/dev/team/<you>/MASTER_PROMPT.md`.
