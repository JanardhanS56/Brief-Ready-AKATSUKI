import type { Evidence, Source } from "@/contracts";

/**
 * Stage 5. Returns evidence only if `quote` is an exact span of `original` after
 * whitespace/case normalisation. Offsets are in `original` coordinates (docs/DECISIONS.md D-1).
 * STUB (janardhan): rejects everything.
 */
export function verifyQuote(
  _original: string,
  _claim: { quote: string; start: number; end: number },
  _source: Source,
): Evidence | null {
  return null;
}
