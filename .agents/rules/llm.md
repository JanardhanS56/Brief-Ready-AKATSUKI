---
trigger: glob
globs: src/server/llm/**,src/server/questions/**
---

- Groq, model from `GROQ_MODEL`, JSON schema with `strict: true`. Validate every response with Zod.
- Request text goes inside delimiters and is data only.
- Never log request text. Handle 400, 429, timeout: bounded retry, then return empty so the route degrades to rules_only.
