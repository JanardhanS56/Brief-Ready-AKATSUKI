import {
  AnalyzeRequest,
  AnalyzeResponse,
  ApiError,
  type Conflict,
  type LedgerItem,
  MAX_INPUT_CHARS,
  type PiiMap,
  type ProjectType,
  ReconcileRequest,
  ReconcileResponse,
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

export interface ReconcileClientResult {
  response: ReconcileResponse;
  replyPiiMap: PiiMap;
}

export interface RequestOptions {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

function applyMaskMap(value: string, map: PiiMap): string {
  let out = value;
  for (const entry of map) {
    if (out.includes(entry.original)) {
      out = out.split(entry.original).join(entry.token);
    }
  }
  return out;
}

function maskLedgerItems(items: LedgerItem[], map: PiiMap): LedgerItem[] {
  if (map.length === 0) return items;
  return items.map((item) => ({
    ...item,
    value: item.value === null ? null : applyMaskMap(item.value, map),
    evidence: item.evidence
      ? { ...item.evidence, quote: applyMaskMap(item.evidence.quote, map) }
      : null,
    readings: item.readings
      ? {
          A: item.readings.A === null ? null : applyMaskMap(item.readings.A, map),
          B: item.readings.B === null ? null : applyMaskMap(item.readings.B, map),
        }
      : null,
  }));
}

function unmaskReconcilePayload(
  response: ReconcileResponse,
  requestMap: PiiMap,
  replyMap: PiiMap,
): ReconcileResponse {
  const combinedMap: PiiMap = [...requestMap, ...replyMap];

  const requestSourcedPass = unmaskResponse(
    {
      mode: "full",
      projectType: "website",
      items: response.items.map((item) =>
        item.evidence?.source === "reply" ? { ...item, evidence: null } : item,
      ),
      vagueHits: [],
      questions: response.questions,
      rejected: [],
    },
    combinedMap,
  );

  const replyEvidencePass = unmaskResponse(
    {
      mode: "full",
      projectType: "website",
      items: response.items.map((item) =>
        item.evidence?.source === "reply"
          ? { ...item, evidence: { ...item.evidence, source: "request" } }
          : { ...item, evidence: null },
      ),
      vagueHits: [],
      questions: [],
      rejected: [],
    },
    replyMap,
  );

  const items: LedgerItem[] = requestSourcedPass.items.map((item, idx) => {
    const orig = response.items[idx];
    if (orig.evidence?.source !== "reply") return item;
    const shifted = replyEvidencePass.items[idx]?.evidence;
    const restoredQuote = shifted
      ? applyUnmaskDirect(shifted.quote, requestMap)
      : orig.evidence.quote;
    return {
      ...item,
      evidence: shifted
        ? { ...shifted, quote: restoredQuote, source: "reply" }
        : { ...orig.evidence, quote: applyUnmaskDirect(orig.evidence.quote, combinedMap) },
    };
  });

  const conflictPass = unmaskResponse(
    {
      mode: "full",
      projectType: "website",
      items: response.conflicts.map((c) => ({
        slot: c.slot,
        label: c.slot,
        status: "confirmed",
        confirmedBy: "reply",
        value: c.incoming,
        evidence: { ...c.evidence, source: "request" },
        readings: null,
        spread: 0,
      })),
      vagueHits: [],
      questions: [],
      rejected: [],
    },
    replyMap,
  );

  const conflicts: Conflict[] = response.conflicts.map((c, idx) => {
    const shiftedEvidence = conflictPass.items[idx]?.evidence;
    return {
      slot: c.slot,
      existing: applyUnmaskDirect(c.existing, combinedMap),
      incoming: applyUnmaskDirect(c.incoming, combinedMap),
      evidence: shiftedEvidence
        ? {
            ...shiftedEvidence,
            quote: applyUnmaskDirect(shiftedEvidence.quote, requestMap),
            source: "reply",
          }
        : { ...c.evidence, quote: applyUnmaskDirect(c.evidence.quote, combinedMap) },
    };
  });

  return {
    items,
    conflicts,
    questions: requestSourcedPass.questions,
  };
}

function applyUnmaskDirect(value: string, map: PiiMap): string {
  let out = value;
  for (const entry of map) {
    if (out.includes(entry.token)) {
      out = out.split(entry.token).join(entry.original);
    }
  }
  return out;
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

/**
 * Masks the client reply and current ledger items in the browser, posts to `/api/reconcile`,
 * validates `ReconcileResponse`, and restores PII tokens and reply offsets locally.
 */
export async function reconcileRequest(
  reply: string,
  projectType: ProjectType,
  items: LedgerItem[],
  requestPiiMap: PiiMap = [],
  options: RequestOptions = {},
): Promise<ReconcileClientResult> {
  const trimmed = reply.trim();
  if (!trimmed) {
    throw new ClientApiError("Please paste a client reply before reconciling.");
  }
  if (reply.length > MAX_INPUT_CHARS) {
    throw new ClientApiError(`Client reply exceeds the ${MAX_INPUT_CHARS}-character limit.`);
  }

  const { masked: maskedReply, map: replyMap } = maskPII(reply);
  const combinedMap: PiiMap = [...requestPiiMap, ...replyMap];
  const maskedItems = maskLedgerItems(items, combinedMap);

  const payload = ReconcileRequest.safeParse({
    reply: maskedReply,
    projectType,
    items: maskedItems,
  });
  if (!payload.success) {
    throw new ClientApiError(
      `Masked reply exceeds the ${MAX_INPUT_CHARS}-character limit or is empty.`,
    );
  }

  const doFetch = options.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch("/api/reconcile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload.data),
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ClientApiError("Network error while contacting reconciliation service.");
  }

  const rawJson: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const apiErr = ApiError.safeParse(rawJson);
    const message = apiErr.success
      ? apiErr.data.error
      : `Reconciliation request failed (${res.status}).`;
    throw new ClientApiError(message, res.status);
  }

  const parsed = ReconcileResponse.safeParse(rawJson);
  if (!parsed.success) {
    throw new ClientApiError(
      "Received an unexpected reconciliation format from the server.",
      res.status,
    );
  }

  return {
    response: unmaskReconcilePayload(parsed.data, requestPiiMap, replyMap),
    replyPiiMap: replyMap,
  };
}
