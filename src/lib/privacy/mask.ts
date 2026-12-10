import type { AnalyzeResponse, Evidence, PiiMap } from "@/contracts";

type CandidateSpan = {
  kind: "EMAIL" | "URL" | "PHONE" | "NAME";
  start: number;
  end: number;
  original: string;
};

type TokenSpan = {
  maskedStart: number;
  maskedEnd: number;
  origStart: number;
  origEnd: number;
};

const spanRegistry = new WeakMap<PiiMap, TokenSpan[]>();

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>()"']+/gi;
const PHONE_PATTERNS = [
  /(?<![\p{L}\p{N}_])\+\d[\d\s().-]{6,18}\d(?![\p{L}\p{N}_])/gu,
  /\(\d{3}\)\s?\d{3}[\s.-]?\d{4}(?![\p{L}\p{N}_])/gu,
  /(?<![\p{L}\p{N}_-])\d{3}[-.\s]\d{3}[-.\s]\d{4}(?![\p{L}\p{N}_-])/gu,
  /(?<![\p{L}\p{N}_-])\d{5}[-.\s]\d{5}(?![\p{L}\p{N}_-])/gu,
  /(?<![\p{L}\p{N}_$£€₹.,])\d{10}(?![\p{L}\p{N}_.,])/gu,
];

const NON_NAME_WORDS = new Set([
  "there",
  "team",
  "all",
  "everyone",
  "everybody",
  "guys",
  "folks",
  "friend",
  "friends",
  "sir",
  "madam",
  "looking",
  "building",
  "writing",
  "reaching",
  "hoping",
  "trying",
  "interested",
  "sorry",
  "ready",
  "available",
]);

const GREETING_PATTERNS = [
  /\b(?:Hi|Hello|Hey|Dear)\s+([A-Z][a-z]{1,24}(?:\s+[A-Z][a-z]{1,24}){0,2})(?=\s*[,!\n\r—-])/g,
  /\b(?:My name is|I am|I'm|This is)\s+([A-Z][a-z]{1,24}(?:\s+[A-Z][a-z]{1,24}){0,2})(?=\s*(?:[,.\n\r!]|$))/g,
];

const SIGNOFF_PATTERNS = [
  /\b(?:Thanks|Thank you|Best regards|Kind regards|Warm regards|Regards|Best|Sincerely|Cheers|Yours)[,!]?(?:[ \t]*\r?\n[ \t]*|[ \t]*,[ \t]+)([A-Z][a-z]{1,24}(?:\s+[A-Z][a-z]{1,24}){0,2})(?=\s*(?:$|\r?\n|[,.!]))/g,
];

function trimUrlTrailingPunct(url: string): string {
  return url.replace(/[.,!?;:)\]]+$/, "");
}

function isPlausibleName(name: string): boolean {
  const words = name.trim().split(/\s+/);
  return words.every((w) => !NON_NAME_WORDS.has(w.toLowerCase()));
}

function overlaps(
  spans: Array<{ start: number; end: number }>,
  start: number,
  end: number,
): boolean {
  return spans.some((s) => s.start < end && s.end > start);
}

function collectCandidates(text: string): CandidateSpan[] {
  const spans: CandidateSpan[] = [];

  for (const match of text.matchAll(EMAIL_RE)) {
    const start = match.index ?? 0;
    const original = match[0];
    if (!overlaps(spans, start, start + original.length)) {
      spans.push({ kind: "EMAIL", start, end: start + original.length, original });
    }
  }

  for (const match of text.matchAll(URL_RE)) {
    const start = match.index ?? 0;
    const original = trimUrlTrailingPunct(match[0]);
    if (original && !overlaps(spans, start, start + original.length)) {
      spans.push({ kind: "URL", start, end: start + original.length, original });
    }
  }

  for (const re of PHONE_PATTERNS) {
    for (const match of text.matchAll(re)) {
      const start = match.index ?? 0;
      const original = match[0];
      const digits = original.replace(/\D/g, "");
      if (
        digits.length >= 7 &&
        digits.length <= 15 &&
        !overlaps(spans, start, start + original.length)
      ) {
        spans.push({ kind: "PHONE", start, end: start + original.length, original });
      }
    }
  }

  for (const re of [...GREETING_PATTERNS, ...SIGNOFF_PATTERNS]) {
    for (const match of text.matchAll(re)) {
      const name = match[1];
      if (!name || !isPlausibleName(name)) continue;
      const fullStart = match.index ?? 0;
      const offsetInMatch = match[0].lastIndexOf(name);
      if (offsetInMatch < 0) continue;
      const start = fullStart + offsetInMatch;
      const end = start + name.length;
      if (!overlaps(spans, start, end)) {
        spans.push({ kind: "NAME", start, end, original: name });
      }
    }
  }

  return spans.sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Runs in the browser before anything is sent. Masks emails, URLs, phones, and heuristic names (D-7). */
export function maskPII(text: string): { masked: string; map: PiiMap } {
  const candidates = collectCandidates(text);
  const map: PiiMap = [];
  if (candidates.length === 0) {
    spanRegistry.set(map, []);
    return { masked: text, map };
  }

  const counters: Record<CandidateSpan["kind"], number> = {
    EMAIL: 0,
    URL: 0,
    PHONE: 0,
    NAME: 0,
  };
  const tokenByKey = new Map<string, string>();
  const tokenSpans: TokenSpan[] = [];

  let masked = "";
  let cursor = 0;

  for (const span of candidates) {
    const key = `${span.kind}:${span.original}`;
    let token = tokenByKey.get(key);
    if (!token) {
      counters[span.kind] += 1;
      token = `[${span.kind}_${counters[span.kind]}]`;
      tokenByKey.set(key, token);
      map.push({ token, original: span.original });
    }

    masked += text.slice(cursor, span.start);
    const maskedStart = masked.length;
    masked += token;
    const maskedEnd = masked.length;
    tokenSpans.push({
      maskedStart,
      maskedEnd,
      origStart: span.start,
      origEnd: span.end,
    });
    cursor = span.end;
  }

  masked += text.slice(cursor);
  spanRegistry.set(map, tokenSpans);
  return { masked, map };
}

function replaceTokens(value: string, map: PiiMap): string {
  let out = value;
  for (const entry of map) {
    if (out.includes(entry.token)) {
      out = out.split(entry.token).join(entry.original);
    }
  }
  return out;
}

function mapOffset(pos: number, isEnd: boolean, spans: TokenSpan[] | undefined): number {
  if (!spans || spans.length === 0) return pos;
  let delta = 0;
  for (const s of spans) {
    if (s.maskedEnd <= pos) {
      delta += s.origEnd - s.origStart - (s.maskedEnd - s.maskedStart);
    } else if (s.maskedStart < pos && pos < s.maskedEnd) {
      return isEnd ? s.origEnd : s.origStart;
    } else {
      break;
    }
  }
  return Math.max(0, pos + delta);
}

function unmaskEvidence(
  evidence: Evidence | null,
  map: PiiMap,
  spans: TokenSpan[] | undefined,
): Evidence | null {
  if (!evidence) return null;
  const quote = replaceTokens(evidence.quote, map);
  if (evidence.source !== "request") return { ...evidence, quote };
  return {
    ...evidence,
    quote,
    start: mapOffset(evidence.start, false, spans),
    end: mapOffset(evidence.end, true, spans),
  };
}

/** Restore originals and shift evidence/vagueHit offsets back to the unmasked text. */
export function unmaskResponse(response: AnalyzeResponse, map: PiiMap): AnalyzeResponse {
  if (map.length === 0) return response;
  const spans = spanRegistry.get(map);

  return {
    ...response,
    items: response.items.map((item) => ({
      ...item,
      value: item.value === null ? null : replaceTokens(item.value, map),
      evidence: unmaskEvidence(item.evidence, map, spans),
      readings: item.readings
        ? {
            A: item.readings.A === null ? null : replaceTokens(item.readings.A, map),
            B: item.readings.B === null ? null : replaceTokens(item.readings.B, map),
          }
        : null,
    })),
    vagueHits: response.vagueHits.map((hit) => ({
      ...hit,
      start: mapOffset(hit.start, false, spans),
      end: mapOffset(hit.end, true, spans),
    })),
    questions: response.questions.map((q) => ({
      ...q,
      text: {
        friendly: replaceTokens(q.text.friendly, map),
        formal: replaceTokens(q.text.formal, map),
      },
      options: q.options.map((opt) => replaceTokens(opt, map)),
    })),
    rejected: response.rejected.map((r) => ({
      ...r,
      quote: replaceTokens(r.quote, map),
    })),
  };
}
