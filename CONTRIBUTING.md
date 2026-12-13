# Contributing to BriefReady

Thank you for contributing to **BriefReady**. Please read the product invariants and workflow guidelines below before opening a pull request.

## Prerequisites

- **Node.js** `>= 22` and `npm`
- Optional: a [Groq](https://console.groq.com/) API key in `.env.local` for live LLM extraction and Divergence Probe evaluation (`rules_only` fallback works without a key)

## Local Setup

```bash
git clone https://github.com/Tejareddy-123-la/Brief-Ready-AKATSUKI.git
cd Brief-Ready-AKATSUKI
npm ci
cp .env.example .env.local   # optional: add GROQ_API_KEY
npm run dev
```

## Verification Checks

Run all checks locally before submitting a pull request:

- `npm run check` — runs TypeScript type-checking (`typecheck`), Vitest unit/integration tests (`test`), Prettier style validation (`format:check`), and production `next build`
- `npm run eval` — runs the deterministic `20`-case gold evaluation harness (`npm run eval:full` loads `.env.local` for live Groq evaluation)
- `npm run e2e` — runs Playwright end-to-end tests
- `npm run boundaries` — verifies file ownership boundaries defined in `ownership.json`

## Pull Request Process

1. Branch from `main`: `<member>/<feat|fix|perf|docs|chore>-<short-name>` (or `integration/<topic>` for lead integration PRs).
2. Follow the commit format enforced by `.githooks/commit-msg`:
   `type(scope): [minor|major|critical] short summary`
3. Never weaken tests, bypass git hooks, or commit `.env*` secrets or personal data.
4. Preserve the core product invariants documented in [AGENTS.md](./AGENTS.md) and [docs/PIPELINE.md](./docs/PIPELINE.md):
   - **No quote, no Confirmed** — every confirmed item must cite an exact span of the source text.
   - **Deterministic labelling** — code decides `Confirmed` / `Unclear` / `Missing`; the template composer never invents facts.
   - **Browser-first privacy** — PII is masked in the browser before leaving the client; the server remains stateless.

For internal team coordination, phase guides, and progress logs, see [docs/dev/](./docs/dev/README.md).
