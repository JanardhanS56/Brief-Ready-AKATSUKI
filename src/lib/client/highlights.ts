import type { LedgerItem, Status, VagueHit } from "@/contracts";

export interface HighlightSegment {
  text: string;
  start: number;
  end: number;
  slots: string[];
  statuses: Status[];
  vagueTerms: string[];
}

interface SpanAnnotation {
  start: number;
  end: number;
  slot?: string;
  status?: Status;
  vagueTerm?: string;
}

function clampSpan(start: number, end: number, length: number): [number, number] | null {
  const s = Math.max(0, Math.min(length, Math.floor(start)));
  const e = Math.max(0, Math.min(length, Math.floor(end)));
  return s < e ? [s, e] : null;
}

/**
 * Splits `text` at every evidence and vague-hit boundary so overlapping or nested
 * spans never duplicate or drop characters.
 */
export function buildHighlightSegments(
  text: string,
  items: LedgerItem[],
  vagueHits: VagueHit[],
): HighlightSegment[] {
  if (text.length === 0) return [];

  const annotations: SpanAnnotation[] = [];
  const points = new Set<number>([0, text.length]);

  for (const item of items) {
    if (!item.evidence || item.evidence.source !== "request") continue;
    const clamped = clampSpan(item.evidence.start, item.evidence.end, text.length);
    if (!clamped) continue;
    const [start, end] = clamped;
    points.add(start);
    points.add(end);
    annotations.push({ start, end, slot: item.slot, status: item.status });
  }

  for (const hit of vagueHits) {
    const clamped = clampSpan(hit.start, hit.end, text.length);
    if (!clamped) continue;
    const [start, end] = clamped;
    points.add(start);
    points.add(end);
    annotations.push({ start, end, vagueTerm: hit.term });
  }

  const sortedPoints = Array.from(points).sort((a, b) => a - b);
  const segments: HighlightSegment[] = [];

  for (let i = 0; i < sortedPoints.length - 1; i += 1) {
    const start = sortedPoints[i];
    const end = sortedPoints[i + 1];
    if (start >= end) continue;

    const slots: string[] = [];
    const statuses: Status[] = [];
    const vagueTerms: string[] = [];

    for (const ann of annotations) {
      if (ann.start <= start && ann.end >= end) {
        if (ann.slot && !slots.includes(ann.slot)) slots.push(ann.slot);
        if (ann.status && !statuses.includes(ann.status)) statuses.push(ann.status);
        if (ann.vagueTerm && !vagueTerms.includes(ann.vagueTerm)) {
          vagueTerms.push(ann.vagueTerm);
        }
      }
    }

    segments.push({
      text: text.slice(start, end),
      start,
      end,
      slots,
      statuses,
      vagueTerms,
    });
  }

  return segments;
}
