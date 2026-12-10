import { z } from "zod";
import { RawClaim, type DecisionSchema } from "@/contracts";
import { getLLMClient, type LLMClient } from "./client";
import { buildExtractClaimsPrompt } from "./prompts";

const ExtractClaimsResponse = z.strictObject({
  claims: z.array(RawClaim),
});

/**
 * Stage 3: Extracts raw claims from the client request for the given schema.
 * Drops any claims whose slot id is not in the schema.
 */
export async function extractClaims(
  text: string,
  schema: DecisionSchema,
  client: LLMClient = getLLMClient(),
): Promise<RawClaim[]> {
  if (!text.trim()) return [];

  const { system, user } = buildExtractClaimsPrompt(text, schema);
  const response = await client.completeJSON({
    system,
    user,
    schema: ExtractClaimsResponse,
    schemaName: "extract_claims",
  });

  const validSlots = new Set(schema.slots.map((s) => s.id));
  return response.claims.filter((claim) => validSlots.has(claim.slot));
}
