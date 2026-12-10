import * as chrono from "chrono-node";
import type { Lexicon, ParsedEntity, VagueHit } from "@/contracts";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildWholeTermRegex(term: string): RegExp | null {
  const parts = term.trim().split(/\s+/).filter(Boolean).map(escapeRegex);
  if (parts.length === 0) return null;
  const pattern = parts.join("\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}_])${pattern}(?![\\p{L}\\p{N}_])`, "giu");
}

function overlaps(
  spans: Array<{ start: number; end: number }>,
  start: number,
  end: number,
): boolean {
  return spans.some((s) => s.start < end && s.end > start);
}

/** Stage 1. Whole-word, case-insensitive, multi-word vague-term matcher. */
export function findVagueTerms(text: string, lexicon: Lexicon): VagueHit[] {
  if (!text || lexicon.terms.length === 0) return [];

  const sortedTerms = [...lexicon.terms].sort((a, b) => b.term.length - a.term.length);
  const hits: VagueHit[] = [];

  for (const entry of sortedTerms) {
    const regex = buildWholeTermRegex(entry.term);
    if (!regex) continue;

    for (const match of text.matchAll(regex)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (!overlaps(hits, start, end)) {
        hits.push({ term: entry.term, start, end });
      }
    }
  }

  return hits.sort((a, b) => a.start - b.start || a.end - b.end);
}

const CURRENCY_PATTERNS = [
  /(?<![\p{L}\p{N}_])[$£€₹]\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKmMbB])?(?![\p{L}\p{N}_])/gu,
  /(?<![\p{L}\p{N}_])\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|INR|CAD|AUD|dollars?|euros?|pounds?|rupees?)(?![\p{L}\p{N}_])/giu,
];

const COUNT_PATTERN =
  /(?<![\p{L}\p{N}_])\d[\d,]*(?:\s?[-–]\s?\d[\d,]*)?\s+(?:pages?|screens?|sections?|views?|tabs?|items?|products?|users?|revisions?|rounds?|weeks?|days?|months?|hours?|features?|forms?|emails?|logos?|concepts?|articles?|posts?|words?)(?![\p{L}\p{N}_])/giu;

const NUMBER_PATTERN = /(?<![\p{L}\p{N}_])\d[\d,]*(?:\.\d+)?(?![\p{L}\p{N}_])/gu;

function collectRegexEntities(
  text: string,
  pattern: RegExp,
  kind: ParsedEntity["kind"],
  entities: ParsedEntity[],
): void {
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (!overlaps(entities, start, end)) {
      entities.push({ kind, text: match[0], start, end });
    }
  }
}

/** Stage 1. Dates (chrono-node), currencies, counts, and standalone numbers. */
export function parseEntities(text: string): ParsedEntity[] {
  if (!text) return [];

  const entities: ParsedEntity[] = [];

  for (const result of chrono.parse(text)) {
    const start = result.index;
    const end = start + result.text.length;
    if (!overlaps(entities, start, end)) {
      entities.push({ kind: "date", text: result.text, start, end });
    }
  }

  for (const pattern of CURRENCY_PATTERNS) {
    collectRegexEntities(text, pattern, "currency", entities);
  }

  collectRegexEntities(text, COUNT_PATTERN, "count", entities);
  collectRegexEntities(text, NUMBER_PATTERN, "number", entities);

  return entities.sort((a, b) => a.start - b.start || a.end - b.end);
}
