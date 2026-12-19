import Groq from "groq-sdk";
import { z } from "zod";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const GROQ_MODEL = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
export const DEFAULT_NVIDIA_MODEL = "qwen/qwen4-35b-a3b";

const DEFAULT_TIMEOUT_MS = 25_000;
const NVIDIA_TIMEOUT_MS = 60_000;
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

export function hasLLMConfig(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim() || process.env.NVIDIA_API_KEY?.trim());
}

export class GroqLLMClient implements LLMClient {
  private readonly groq: Groq;
  private readonly model: string;

  constructor(apiKey?: string, model: string = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL) {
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

export class NvidiaLLMClient implements LLMClient {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(
    apiKey: string = process.env.NVIDIA_API_KEY ?? "",
    model: string = process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL,
  ) {
    if (!apiKey.trim()) {
      throw new Error("NVIDIA_API_KEY is not set");
    }
    this.apiKey = apiKey;
    this.model = model;
  }

  async completeJSON<T>(opts: CompleteJSONOptions<T>): Promise<T> {
    const timeoutMs = opts.timeoutMs ?? NVIDIA_TIMEOUT_MS;
    const maxRetries = opts.maxRetries ?? DEFAULT_MAX_RETRIES;
    const jsonSchema = toGroqStrictSchema(opts.schema);

    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
          method: "POST",
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: this.model,
            temperature: 0,
            max_tokens: opts.maxTokens ?? DEFAULT_MAX_TOKENS,
            // Thinking models on NVIDIA NIM exhaust max_tokens on reasoning_content if enabled.
            chat_template_kwargs: { enable_thinking: false },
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
          }),
        });

        if (!res.ok) {
          throw Object.assign(new Error(`NVIDIA NIM HTTP ${res.status}`), { status: res.status });
        }

        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string | null } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error("Empty response from LLM");
        }

        const parsed = JSON.parse(content);
        return opts.schema.parse(parsed);
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries) {
          await sleep(250 * 2 ** attempt);
        }
      } finally {
        clearTimeout(timer);
      }
    }

    throw lastError instanceof Error ? lastError : new Error("LLM request failed");
  }
}

export class FallbackLLMClient implements LLMClient {
  private readonly primary: LLMClient;
  private readonly secondary: LLMClient;

  constructor(primary: LLMClient, secondary: LLMClient) {
    this.primary = primary;
    this.secondary = secondary;
  }

  async completeJSON<T>(opts: CompleteJSONOptions<T>): Promise<T> {
    try {
      return await this.primary.completeJSON(opts);
    } catch {
      return await this.secondary.completeJSON(opts);
    }
  }
}

let cachedClient: LLMClient | null = null;
let cachedSignature: string | null = null;

function envSignature(): string {
  return [
    process.env.LLM_PROVIDER ?? "",
    Boolean(process.env.GROQ_API_KEY?.trim()),
    process.env.GROQ_MODEL ?? "",
    Boolean(process.env.NVIDIA_API_KEY?.trim()),
    process.env.NVIDIA_MODEL ?? "",
  ].join("|");
}

export function resetLLMClient(): void {
  cachedClient = null;
  cachedSignature = null;
}

export function getLLMClient(): LLMClient {
  const sig = envSignature();
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }

  const provider = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
  const hasNvidia = Boolean(process.env.NVIDIA_API_KEY?.trim());

  let client: LLMClient;
  if (provider === "nvidia") {
    const nvidia = new NvidiaLLMClient();
    client = hasGroq ? new FallbackLLMClient(nvidia, new GroqLLMClient()) : nvidia;
  } else if (provider === "groq") {
    client = new GroqLLMClient();
  } else if (hasGroq && hasNvidia) {
    client = new FallbackLLMClient(new GroqLLMClient(), new NvidiaLLMClient());
  } else if (hasNvidia) {
    client = new NvidiaLLMClient();
  } else {
    client = new GroqLLMClient();
  }

  cachedClient = client;
  cachedSignature = sig;
  return client;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
