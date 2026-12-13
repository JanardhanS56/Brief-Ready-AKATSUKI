import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { DEFAULT_GROQ_MODEL, GROQ_MODEL, GroqLLMClient, toGroqStrictSchema } from "./client";

describe("toGroqStrictSchema", () => {
  it("strips unsupported JSON Schema keywords while preserving structure", () => {
    const schema = z.strictObject({
      effort: z.number().int().min(1).max(5).nullable(),
      quote: z.string().min(1),
    });

    const jsonSchema = toGroqStrictSchema(schema);
    expect(jsonSchema).not.toHaveProperty("$schema");
    const props = jsonSchema.properties as Record<string, Record<string, unknown>>;
    expect(props.quote).not.toHaveProperty("minLength");
    expect(jsonSchema.additionalProperties).toBe(false);
  });
});

describe("GroqLLMClient", () => {
  it("uses openai/gpt-oss-120b as the default fallback model", () => {
    expect(DEFAULT_GROQ_MODEL).toBe("openai/gpt-oss-120b");
    if (!process.env.GROQ_MODEL) {
      expect(GROQ_MODEL).toBe("openai/gpt-oss-120b");
    }
  });

  it("throws if GROQ_API_KEY is missing", () => {
    const prev = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      expect(() => new GroqLLMClient()).toThrow("GROQ_API_KEY is not set");
    } finally {
      if (prev !== undefined) process.env.GROQ_API_KEY = prev;
    }
  });

  it("retries on transient failure and validates with Zod", async () => {
    const client = new GroqLLMClient("test-key", "test-model");
    const createMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("429 rate limit"))
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ count: 3 }) } }],
      });

    (client as unknown as { groq: { chat: { completions: { create: typeof createMock } } } }).groq =
      {
        chat: { completions: { create: createMock } },
      };

    const result = await client.completeJSON({
      system: "sys",
      user: "usr",
      schema: z.strictObject({ count: z.number().int().min(1).max(5) }),
      schemaName: "test_schema",
      maxRetries: 1,
    });

    expect(result).toEqual({ count: 3 });
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("passes reasoning_effort=low only for reasoning models", async () => {
    const reasoningClient = new GroqLLMClient("test-key", "openai/gpt-oss-120b");
    const reasoningCreate = vi.fn().mockResolvedValue({
      choices: [{ message: { content: JSON.stringify({ count: 2 }) } }],
    });
    (
      reasoningClient as unknown as {
        groq: { chat: { completions: { create: typeof reasoningCreate } } };
      }
    ).groq = { chat: { completions: { create: reasoningCreate } } };

    await reasoningClient.completeJSON({
      system: "sys",
      user: "usr",
      schema: z.strictObject({ count: z.number().int().min(1).max(5) }),
      schemaName: "test_schema",
      maxRetries: 0,
    });
    expect(reasoningCreate.mock.calls[0]?.[0]).toMatchObject({ reasoning_effort: "low" });

    const standardClient = new GroqLLMClient("test-key", "llama-3.3-70b-versatile");
    const standardCreate = vi.fn().mockResolvedValue({
      choices: [{ message: { content: JSON.stringify({ count: 2 }) } }],
    });
    (
      standardClient as unknown as {
        groq: { chat: { completions: { create: typeof standardCreate } } };
      }
    ).groq = { chat: { completions: { create: standardCreate } } };

    await standardClient.completeJSON({
      system: "sys",
      user: "usr",
      schema: z.strictObject({ count: z.number().int().min(1).max(5) }),
      schemaName: "test_schema",
      maxRetries: 0,
    });
    expect(standardCreate.mock.calls[0]?.[0]).not.toHaveProperty("reasoning_effort");
  });

  it("fails after exhausting retries when Zod validation fails", async () => {
    const client = new GroqLLMClient("test-key", "test-model");
    const createMock = vi.fn().mockResolvedValue({
      choices: [{ message: { content: JSON.stringify({ count: 99 }) } }],
    });

    (client as unknown as { groq: { chat: { completions: { create: typeof createMock } } } }).groq =
      {
        chat: { completions: { create: createMock } },
      };

    await expect(
      client.completeJSON({
        system: "sys",
        user: "usr",
        schema: z.strictObject({ count: z.number().int().min(1).max(5) }),
        schemaName: "test_schema",
        maxRetries: 1,
      }),
    ).rejects.toThrow();
    expect(createMock).toHaveBeenCalledTimes(2);
  });
});
