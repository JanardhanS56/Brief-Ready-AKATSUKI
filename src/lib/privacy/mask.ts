import type {
  AnalyzeResponse,
  Evidence,
  LedgerItem,
  PiiMap,
  Question,
  ReconcileResponse,
} from "@/contracts";

export type MaskOptions = {
  /** Optional prefix for generated tokens, e.g. `"REPLY"` -> `[REPLY_EMAIL_1]`. */
  prefix?: string;
  /** Existing PII map whose tokens and counters should never be reused. */
  existingMap?: PiiMap;
};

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
const entrySpanRegistry = new WeakMap<PiiMap[number], { tokens: string[]; spans: TokenSpan[] }>();

const TOKEN_PARTS_RE = /^\[(?:([A-Z0-9_]+)_)?(EMAIL|URL|PHONE|NAME)_(\d+)\]$/;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_RE = /\b(?:https?:\/\/|www\.|wa\.me\/)[^\s<>()"']+/gi;
const PHONE_PATTERNS = [
  /\(\+\d{1,3}\)\s?\d[\d\s().-]{5,16}\d(?![\p{L}\p{N}_])/gu,
  /(?<![\p{L}\p{N}_(])\+[\s\u200B-\u200F]*\d[\d\s().\-\u200B-\u200F]{6,18}\d(?![\p{L}\p{N}_])/gu,
  /(?<![\p{L}\p{N}_-])00\s?\d{1,3}[\s.-]\d[\d\s().-]{5,15}\d(?![\p{L}\p{N}_-])/gu,
  /\(\d{3}\)\s?\d{3}[\s.-]?\d{4}(?![\p{L}\p{N}_])/gu,
  /(?<![\p{L}\p{N}_-])0[1-9](?:[\s.-]\d{2}){4}(?![\p{L}\p{N}_-])/gu,
  /(?<![\p{L}\p{N}_-])\d{3}[-.\s]\d{3}[-.\s]\d{4}(?![\p{L}\p{N}_-])/gu,
  /(?<![\p{L}\p{N}_-])\d{5}[-.\s]\d{5}(?![\p{L}\p{N}_-])/gu,
  /(?<![\p{L}\p{N}_$£€₹.,-])0\d{4}[\s.-]?\d{6}(?![\p{L}\p{N}_-]|[.,]\d)/gu,
  /(?<![\p{L}\p{N}_$£€₹.,-])0\d{5}[\s.-]\d{5}(?![\p{L}\p{N}_-]|[.,]\d)/gu,
  /(?<![\p{L}\p{N}_$£€₹.,])\d{10}(?![\p{L}\p{N}_]|[.,]\d)/gu,
  /(?<![\p{L}\p{N}_])(?:whatsapp|wa|tel|t[eé]l[eé]phone|phone|call|mob(?:ile)?)\s*[:#-]?\s*((?:\+[\s\u200B-\u200F]*\d|00\d|\(?\d)[\d\s().\-\u200B-\u200F]{6,18}\d)(?![\p{L}\p{N}_])/giu,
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
  "tous",
  "todos",
  "amigos",
  "équipe",
  "equipe",
  "equipo",
  "mundo",
]);

const NAME_PART = "\\p{Lu}[\\p{Ll}'’]{1,24}(?:-\\p{Lu}?[\\p{Ll}'’]{1,24})?";
const NAME_PATTERN = `(${NAME_PART}(?:\\s+${NAME_PART}){0,2})`;

const GREETING_PATTERNS = [
  new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:Hi|Hello|Hey|Dear|Bonjour|Salut|Hola)\\s+${NAME_PATTERN}(?=\\s*[,!\\n\\r—-])`,
    "gu",
  ),
  new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:My name is|I am|I'm|This is|Je m'appelle|Me llamo|Soy)\\s+${NAME_PATTERN}(?=\\s*(?:[,\\.\\n\\r!]|$))`,
    "gu",
  ),
];

const SIGNOFF_PATTERNS = [
  new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:Thanks|Thank you|Best regards|Kind regards|Warm regards|Regards|Best|Sincerely|Cheers|Yours|Cordialement|Merci|Saludos|Gracias)[,!]?(?:[ \\t]*\\r?\\n[ \\t]*|[ \\t]*,[ \\t]+)${NAME_PATTERN}(?=\\s*(?:$|\\r?\\n|[,.!]))`,
    "gu",
  ),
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
      const original = match[1] ?? match[0];
      const fullStart = match.index ?? 0;
      const offsetInMatch = match[1] ? match[0].lastIndexOf(original) : 0;
      if (offsetInMatch < 0) continue;
      const start = fullStart + offsetInMatch;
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

function normalizePrefix(prefix?: string): string {
  if (!prefix) return "";
  const cleaned = prefix
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned ? `${cleaned}_` : "";
}

function registerSpans(map: PiiMap, spans: TokenSpan[]): void {
  spanRegistry.set(map, spans);
  if (map.length > 0) {
    entrySpanRegistry.set(map[0], { tokens: map.map((e) => e.token), spans });
  }
}

function getSpans(map: PiiMap): TokenSpan[] | undefined {
  const direct = spanRegistry.get(map);
  if (direct) return direct;
  if (map.length === 0) return [];
  const byFirst = entrySpanRegistry.get(map[0]);
  if (
    byFirst &&
    byFirst.tokens.length === map.length &&
    byFirst.tokens.every((token, index) => map[index]?.token === token)
  ) {
    return byFirst.spans;
  }
  return undefined;
}

/** Runs in the browser before anything is sent. Masks emails, URLs, phones, and heuristic names (D-7). */
export function maskPII(text: string, options: MaskOptions = {}): { masked: string; map: PiiMap } {
  const candidates = collectCandidates(text);
  const map: PiiMap = [];
  if (candidates.length === 0) {
    registerSpans(map, []);
    return { masked: text, map };
  }

  const tokenPrefix = normalizePrefix(options.prefix);
  const usedTokens = new Set((options.existingMap ?? []).map((entry) => entry.token));
  const counters: Record<CandidateSpan["kind"], number> = {
    EMAIL: 0,
    URL: 0,
    PHONE: 0,
    NAME: 0,
  };
  for (const entry of options.existingMap ?? []) {
    const match = TOKEN_PARTS_RE.exec(entry.token);
    if (!match) continue;
    const entryPrefix = match[1] ? `${match[1]}_` : "";
    const kind = match[2] as CandidateSpan["kind"];
    const num = Number(match[3]);
    if (entryPrefix === tokenPrefix && Number.isFinite(num) && num > counters[kind]) {
      counters[kind] = num;
    }
  }

  const tokenByKey = new Map<string, string>();
  const tokenSpans: TokenSpan[] = [];

  let masked = "";
  let cursor = 0;

  for (const span of candidates) {
    const key = `${span.kind}:${span.original}`;
    let token = tokenByKey.get(key);
    if (!token) {
      do {
        counters[span.kind] += 1;
        token = `[${tokenPrefix}${span.kind}_${counters[span.kind]}]`;
      } while (usedTokens.has(token));
      usedTokens.add(token);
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
  registerSpans(map, tokenSpans);
  return { masked, map };
}

function replaceTokensOrdered(value: string, maps: PiiMap[]): string {
  const lookup = new Map<string, string>();
  for (const map of maps) {
    for (const entry of map) {
      if (!lookup.has(entry.token)) {
        lookup.set(entry.token, entry.original);
      }
    }
  }
  if (lookup.size === 0) return value;

  const escaped = [...lookup.keys()]
    .sort((a, b) => b.length - a.length)
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(escaped.join("|"), "g");
  return value.replace(pattern, (match) => lookup.get(match) ?? match);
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
  maps: PiiMap[],
  spans: TokenSpan[] | undefined,
  shiftSource: Evidence["source"] | null = "request",
): Evidence | null {
  if (!evidence) return null;
  const quote = replaceTokensOrdered(evidence.quote, maps);
  if (shiftSource === null || evidence.source !== shiftSource) return { ...evidence, quote };
  return {
    ...evidence,
    quote,
    start: mapOffset(evidence.start, false, spans),
    end: mapOffset(evidence.end, true, spans),
  };
}

function unmaskReadings(readings: LedgerItem["readings"], maps: PiiMap[]): LedgerItem["readings"] {
  if (!readings) return null;
  return {
    A: readings.A === null ? null : replaceTokensOrdered(readings.A, maps),
    B: readings.B === null ? null : replaceTokensOrdered(readings.B, maps),
  };
}

function unmaskQuestions(questions: Question[], maps: PiiMap[]): Question[] {
  return questions.map((q) => ({
    ...q,
    text: {
      friendly: replaceTokensOrdered(q.text.friendly, maps),
      formal: replaceTokensOrdered(q.text.formal, maps),
    },
    options: q.options.map((opt) => replaceTokensOrdered(opt, maps)),
  }));
}

/** Restore originals and shift evidence/vagueHit offsets back to the unmasked text. */
export function unmaskResponse(response: AnalyzeResponse, map: PiiMap): AnalyzeResponse {
  if (map.length === 0) return response;
  const spans = getSpans(map);
  const maps = [map];

  return {
    ...response,
    items: response.items.map((item) => ({
      ...item,
      value: item.value === null ? null : replaceTokensOrdered(item.value, maps),
      evidence: unmaskEvidence(item.evidence, maps, spans),
      readings: unmaskReadings(item.readings, maps),
    })),
    vagueHits: response.vagueHits.map((hit) => ({
      ...hit,
      start: mapOffset(hit.start, false, spans),
      end: mapOffset(hit.end, true, spans),
    })),
    questions: unmaskQuestions(response.questions, maps),
    rejected: response.rejected.map((r) => ({
      ...r,
      quote: replaceTokensOrdered(r.quote, maps),
    })),
  };
}

/**
 * Restores PII tokens and reply evidence offsets on a `ReconcileResponse`.
 * Unmasks reply-sourced fields with `replyMap` before `requestMap` so any
 * overlapping token names resolve to the reply's PII rather than the request's.
 */
export function unmaskReconcileResponse(
  response: ReconcileResponse,
  requestMap: PiiMap,
  replyMap: PiiMap,
): ReconcileResponse {
  if (requestMap.length === 0 && replyMap.length === 0) return response;
  const replySpans = getSpans(replyMap);
  const replyFirst = [replyMap, requestMap];
  const requestFirst = [requestMap, replyMap];

  return {
    items: response.items.map((item) => {
      const fromReply = item.confirmedBy === "reply" || item.evidence?.source === "reply";
      const orderedMaps = fromReply ? replyFirst : requestFirst;
      return {
        ...item,
        value: item.value === null ? null : replaceTokensOrdered(item.value, orderedMaps),
        evidence: unmaskEvidence(
          item.evidence,
          item.evidence?.source === "reply" ? replyFirst : requestFirst,
          item.evidence?.source === "reply" ? replySpans : undefined,
          "reply",
        ),
        readings: unmaskReadings(item.readings, orderedMaps),
      };
    }),
    conflicts: response.conflicts.map((conflict) => ({
      ...conflict,
      existing: replaceTokensOrdered(conflict.existing, requestFirst),
      incoming: replaceTokensOrdered(conflict.incoming, replyFirst),
      evidence: unmaskEvidence(conflict.evidence, replyFirst, replySpans, "reply")!,
    })),
    questions: unmaskQuestions(response.questions, replyFirst),
  };
}
