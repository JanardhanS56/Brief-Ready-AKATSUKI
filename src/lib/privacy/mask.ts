import type { AnalyzeResponse, PiiMap } from "@/contracts";

/** Runs in the browser before anything is sent. STUB (janardhan): masks nothing yet. */
export function maskPII(text: string): { masked: string; map: PiiMap } {
  return { masked: text, map: [] };
}

/** Restore originals and shift evidence offsets back to the unmasked text. STUB (janardhan). */
export function unmaskResponse(response: AnalyzeResponse, _map: PiiMap): AnalyzeResponse {
  return response;
}
