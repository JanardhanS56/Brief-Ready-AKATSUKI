# BriefReady
Turns a vague project request into an evidence-backed brief by measuring how differently two honest builders could read it.
Team AKATSUKI

[![Architecture diagram of tejareddy-123-la/brief-ready-akatsuki](https://gitdiagram.com/tejareddy-123-la/brief-ready-akatsuki/diagram.png)](https://gitdiagram.com/tejareddy-123-la/brief-ready-akatsuki?utm_source=readme&utm_medium=picture)

## Run
    npm ci
    cp .env.example .env.local   # add your GROQ_API_KEY
    npm run dev

## Contribute
Read `docs/SETUP.md`, then `AGENTS.md`.

## Disclosure
AI coding agents used during the build: Google Antigravity. AI assistance was also used to draft the plan and generate this repo scaffold (Claude).
Runtime model: Groq-hosted LLM. Libraries: see `package.json`.

LIVE LINK: https://brief-ready-akatsuki.vercel.app
