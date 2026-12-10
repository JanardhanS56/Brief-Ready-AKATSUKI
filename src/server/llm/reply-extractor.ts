import { z } from "zod";
import { RawClaim, type DecisionSchema, type LedgerItem } from "@/contracts";
import { getLLMClient, type LLMClient } from "./client";
import { buildReplyClaimsPrompt } from "./prompts";

const ReplyClaimsResponse = z.strictObject({
  claims: z.array(RawClaim),
});

/**
 * Phase 3: Extracts claims from the client's reply for open or conflicting slots.
 * Drops any claims whose slot id is not in the schema.
 */
export async function extractReplyClaims(
  reply: string,
  schema: DecisionSchema,
  items: LedgerItem[],
  client: LLMClient = getLLMClient(),
): Promise<RawClaim[]> {
  if (!reply.trim()) return [];

  const { system, user } = buildReplyClaimsPrompt(reply, schema, items);
  const response = await client.completeJSON({
    system,
    user,
    schema: ReplyClaimsResponse,
    schemaName: "extract_reply_claims",
  });

  const validSlots = new Set(schema.slots.map((s) => s.id));
  return response.claims.filter((claim) => validSlots.has(claim.slot));
}
