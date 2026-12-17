import type { Evidence, Source } from "@/contracts";

const WORD_CHAR = /[\p{L}\p{N}_]/u;

function normalizeSimple(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

function codePointBefore(text: string, index: number): string {
  if (index <= 0) return "";
  const code = text.charCodeAt(index - 1);
  if (code >= 0xdc00 && code <= 0xdfff && index >= 2) {
    const lead = text.charCodeAt(index - 2);
    if (lead >= 0xd800 && lead <= 0xdbff) return text.slice(index - 2, index);
  }
  return text[index - 1];
}

function codePointAt(text: string, index: number): string {
  const cp = text.codePointAt(index);
  return cp === undefined ? "" : String.fromCodePoint(cp);
}

function hasWordBoundaries(original: string, start: number, end: number): boolean {
  if (start >= end) return false;
  const first = codePointAt(original, start);
  if (WORD_CHAR.test(first) && start > 0 && WORD_CHAR.test(codePointBefore(original, start))) {
    return false;
  }
  const last = codePointBefore(original, end);
  if (WORD_CHAR.test(last) && end < original.length && WORD_CHAR.test(codePointAt(original, end))) {
    return false;
  }
  return true;
}

type NormalizedMap = {
  norm: string;
  starts: number[];
  ends: number[];
};

function buildNormalizedMap(original: string): NormalizedMap {
  let norm = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let inSpace = true;

  for (let i = 0; i < original.length;) {
    const cp = original.codePointAt(i)!;
    const ch = String.fromCodePoint(cp);
    const step = ch.length;

    if (/\s/.test(ch)) {
      if (!inSpace) {
        norm += " ";
        starts.push(i);
        ends.push(i + step);
        inSpace = true;
      }
    } else {
      const lower = ch.toLowerCase();
      for (let j = 0; j < lower.length; j++) {
        norm += lower[j];
        starts.push(i);
        ends.push(i + step);
      }
      inSpace = false;
    }
    i += step;
  }

  return { norm, starts, ends };
}

/**
 * Stage 5. Returns evidence only if `quote` is an exact span of `original` after
 * whitespace/case normalisation. Offsets are in `original` coordinates (docs/DECISIONS.md D-1).
 */
export function verifyQuote(
  original: string,
  claim: { quote: string; start: number; end: number },
  source: Source,
): Evidence | null {
  if (!original) return null;
  const normQuote = normalizeSimple(claim.quote);
  if (!normQuote) return null;

  // D-1: Try the model-supplied offsets first when valid and untrimmed-exact.
  if (
    Number.isInteger(claim.start) &&
    Number.isInteger(claim.end) &&
    claim.start >= 0 &&
    claim.end <= original.length &&
    claim.start < claim.end
  ) {
    const slice = original.slice(claim.start, claim.end);
    if (
      slice === slice.trim() &&
      normalizeSimple(slice) === normQuote &&
      hasWordBoundaries(original, claim.start, claim.end)
    ) {
      return { quote: slice, start: claim.start, end: claim.end, source };
    }
  }

  const { norm, starts, ends } = buildNormalizedMap(original);
  const matches: Array<{ start: number; end: number }> = [];
  let pos = 0;

  while (pos <= norm.length - normQuote.length) {
    const idx = norm.indexOf(normQuote, pos);
    if (idx === -1) break;
    const endIdx = idx + normQuote.length - 1;
    const cleanStartBoundary = idx === 0 || starts[idx] !== starts[idx - 1];
    const cleanEndBoundary = endIdx === norm.length - 1 || ends[endIdx] !== ends[endIdx + 1];

    if (cleanStartBoundary && cleanEndBoundary) {
      const origStart = starts[idx];
      const origEnd = ends[endIdx];
      if (hasWordBoundaries(original, origStart, origEnd)) {
        matches.push({ start: origStart, end: origEnd });
      }
    }
    pos = idx + 1;
  }

  if (matches.length === 0) return null;

  let best = matches[0];
  if (Number.isFinite(claim.start) && claim.start >= 0) {
    let bestDist = Math.abs(best.start - claim.start);
    for (let i = 1; i < matches.length; i++) {
      const dist = Math.abs(matches[i].start - claim.start);
      if (dist < bestDist) {
        best = matches[i];
        bestDist = dist;
      }
    }
  }

  return {
    quote: original.slice(best.start, best.end),
    start: best.start,
    end: best.end,
    source,
  };
}
