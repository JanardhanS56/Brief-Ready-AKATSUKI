import {
  AnalyzeRequest,
  AnalyzeResponse,
  ApiError,
  MAX_INPUT_CHARS,
  type PiiMap,
  type ProjectType,
} from "@/contracts";
import { maskPII, unmaskResponse } from "@/lib/privacy/mask";

export class ClientApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
  }
}

export interface AnalyzeClientResult {
  response: AnalyzeResponse;
  piiMap: PiiMap;
}

export interface RequestOptions {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

/**
 * Masks PII in the browser, posts to `/api/analyze`, validates the JSON contract,
 * and restores masked values and original character offsets on the response.
 */
export async function analyzeRequest(
  text: string,
  projectType?: ProjectType,
  options: RequestOptions = {},
): Promise<AnalyzeClientResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new ClientApiError("Please paste a client request before analyzing.");
  }
  if (text.length > MAX_INPUT_CHARS) {
    throw new ClientApiError(`Request exceeds the ${MAX_INPUT_CHARS}-character limit.`);
  }

  const { masked, map } = maskPII(text);
  const payload = AnalyzeRequest.safeParse(
    projectType ? { text: masked, projectType } : { text: masked },
  );
  if (!payload.success) {
    throw new ClientApiError(
      `Masked request exceeds the ${MAX_INPUT_CHARS}-character limit or is empty.`,
    );
  }

  const doFetch = options.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload.data),
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ClientApiError("Network error while contacting analysis service.");
  }

  const rawJson: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const apiErr = ApiError.safeParse(rawJson);
    const message = apiErr.success ? apiErr.data.error : `Analysis request failed (${res.status}).`;
    throw new ClientApiError(message, res.status);
  }

  const parsed = AnalyzeResponse.safeParse(rawJson);
  if (!parsed.success) {
    throw new ClientApiError("Received an unexpected response format from the server.", res.status);
  }

  return {
    response: unmaskResponse(parsed.data, map),
    piiMap: map,
  };
}
