import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { GroqLLMClient, toGroqStrictSchema } from "./client";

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
