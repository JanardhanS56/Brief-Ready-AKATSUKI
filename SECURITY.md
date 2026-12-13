# Security Policy

## Privacy & Security Architecture

BriefReady is designed as a stateless, privacy-preserving application:

- **In-browser PII masking:** Emails, URLs, phone numbers, and heuristic greeting/sign-off names are masked into tokens locally (`src/lib/privacy/mask.ts`) before requests are sent to `/api/analyze` or `/api/reconcile`, and restored locally on return.
- **Stateless server routes:** Next.js API routes never persist or log client request or reply text (`src/server/pipeline/security.test.ts` enforces zero server logging and zero client exposure of `GROQ_API_KEY`).
- **Prompt-injection defence:** Untrusted request and reply text is delimited inside `<client_request>...</client_request>` tags, all LLM responses are validated with strict Zod schemas, and deterministic verification (`verifyQuote` + `labelSlots` + `reconcile`) prevents fabricated claims from entering the brief.
- **Abuse controls:** Per-IP sliding-window rate limiting (`20 req/min` per route namespace) and request payload byte caps are enforced on API routes.

## Reporting a Vulnerability

If you discover a security or privacy vulnerability (such as PII leakage, prompt-injection bypasses, or ungrounded `Confirmed` outputs):

1. **Do not** disclose sensitive exploit details or real personal data in a public issue.
2. Open a private GitHub Security Advisory on the repository (or contact the maintainers directly via GitHub).
3. Include steps to reproduce, affected files/routes, and expected vs. actual behavior.

Maintainers will acknowledge reports promptly and prioritize fixes affecting grounding correctness, PII privacy, or server security as `[critical]`.
