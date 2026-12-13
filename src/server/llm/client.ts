import Groq from "groq-sdk";
import { z } from "zod";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const GROQ_MODEL = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;

const DEFAULT_TIMEOUT_MS = 25_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_MAX_TOKENS = 4096;
const REASONING_MODEL_RE = /(?:gpt-oss|qwen3|deepseek-r1)/i;

export interface CompleteJSONOptions<T> {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  schemaName: string;
  timeoutMs?: number;
  maxRetries?: number;
  maxTokens?: number;
}

export interface LLMClient {
  completeJSON<T>(opts: CompleteJSONOptions<T>): Promise<T>;
}

const STRIPPED_JSON_SCHEMA_KEYS = new Set([
  "$schema",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "minLength",
  "maxLength",
  "pattern",
  "format",
  "default",
]);

/**
 * Converts a Zod schema into a JSON Schema compatible with Groq strict mode
 * by stripping keywords that Groq's structured output validator rejects.
 * Full Zod validation is still enforced on the parsed response.
 */
export function toGroqStrictSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema) as Record<string, unknown>;
  return stripUnsupportedKeywords(raw) as Record<string, unknown>;
}

function stripUnsupportedKeywords(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(stripUnsupportedKeywords);
  }
  if (node !== null && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node)) {
      if (STRIPPED_JSON_SCHEMA_KEYS.has(key)) continue;
      out[key] = stripUnsupportedKeywords(value);
    }
    return out;
  }
  return node;
}

export class GroqLLMClient implements LLMClient {
  private readonly groq: Groq;
  private readonly model: string;

  constructor(apiKey?: string, model: string = GROQ_MODEL) {
    const key = apiKey ?? process.env.GROQ_API_KEY;
    if (!key) {
      throw new Error("GROQ_API_KEY is not set");
    }
    this.groq = new Groq({ apiKey: key });
    this.model = model;
  }

  async completeJSON<T>(opts: CompleteJSONOptions<T>): Promise<T> {
    const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const maxRetries = opts.maxRetries ?? DEFAULT_MAX_RETRIES;
    const jsonSchema = toGroqStrictSchema(opts.schema);

    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const completion = await this.groq.chat.completions.create(
          {
            model: this.model,
            temperature: 0,
            max_completion_tokens: opts.maxTokens ?? DEFAULT_MAX_TOKENS,
            ...(REASONING_MODEL_RE.test(this.model) ? { reasoning_effort: "low" as const } : {}),
            messages: [
              { role: "system", content: opts.system },
              { role: "user", content: opts.user },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: opts.schemaName,
                strict: true,
                schema: jsonSchema,
              },
            },
          },
          { signal: controller.signal },
        );

        const content = completion.choices[0]?.message?.content;
        if (!content) {
          throw new Error("Empty response from LLM");
        }

        const parsed = JSON.parse(content);
        return opts.schema.parse(parsed);
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries) {
          await sleep(100 * 2 ** attempt);
        }
      } finally {
        clearTimeout(timer);
      }
    }

    throw lastError instanceof Error ? lastError : new Error("LLM request failed");
  }
}

let cachedClient: LLMClient | null = null;

export function getLLMClient(): LLMClient {
  if (!cachedClient) {
    cachedClient = new GroqLLMClient();
  }
  return cachedClient;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
