import type { Conflict, Evidence, LedgerItem, ProbeSlot, RawClaim, VagueHit } from "@/contracts";
import { computeSpread } from "@/server/llm/probe";
import { getLexicon } from "@/shared/data";
import { findVagueTerms } from "./rules";
import { verifyQuote } from "./verifier";

const AMBIGUOUS_CUE_PATTERNS = [
  /\b(?:flexible|maybe|perhaps|possibly|probably|roughly|approx(?:imately)?|tbd|to be decided|to be confirmed|not sure|unsure|uncertain|depends|let'?s discuss|we'?ll see)\b/i,
  /\beither\b.+\bor\b/i,
  /\b(?:at least|up to|or more|or less|or so)\b/i,
  /\b(?:about|around)\s+(?:[$€£₹]?\d|a\s+(?:day|week|month)|one|two|three|four|five|six|seven|eight|nine|ten|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i,
  /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+or\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i,
];

const NUMERIC_RANGE_RE = /\b[$€£₹]?\d[\d,.]*\s*(?:-|–|\bto\b|\bor\b)\s*[$€£₹]?\d[\d,.]*\b/i;

function normalizeValue(value: string | null): string {
  return value
    ? value
        .trim()
        .replace(/[\s_]+/g, " ")
        .toLowerCase()
    : "";
}

function hasVagueOverlap(start: number, end: number, vagueHits: VagueHit[]): boolean {
  return vagueHits.some((hit) => hit.start < end && hit.end > start);
}

function hasAmbiguousPhrase(text: string): boolean {
  if (AMBIGUOUS_CUE_PATTERNS.some((re) => re.test(text))) return true;
  const withoutIsoDates = text.replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, "");
  return NUMERIC_RANGE_RE.test(withoutIsoDates);
}

function readersAgree(probeSlot: ProbeSlot | undefined): boolean {
  if (!probeSlot) return false;
  const a = normalizeValue(probeSlot.a.normalized);
  const b = normalizeValue(probeSlot.b.normalized);
  return a.length > 0 && b.length > 0 && a === b;
}

function claimMatchesProbe(value: string, probeSlot: ProbeSlot | undefined): boolean {
  if (!probeSlot || !readersAgree(probeSlot)) return false;
  const normalized = normalizeValue(value);
  return normalized.length > 0 && normalized === normalizeValue(probeSlot.a.normalized);
}

function formatReadings(
  probeSlot: ProbeSlot | undefined,
  fallback: LedgerItem["readings"],
): LedgerItem["readings"] {
  if (!probeSlot) return fallback;
  if (probeSlot.a.value === null && probeSlot.b.value === null) return fallback;
  return { A: probeSlot.a.value, B: probeSlot.b.value };
}

type VerifiedReplyClaim = {
  value: string;
  evidence: Evidence;
  vague: boolean;
  groundedWithProbe: boolean;
};

function candidateRank(c: VerifiedReplyClaim): number {
  if (!c.vague && c.groundedWithProbe) return 2;
  if (!c.vague) return 1;
  return 0;
}

/**
 * Phase 3. Verify incoming reply claims against `reply` (source="reply"),
 * promote missing/unclear items (requiring probe agreement when `probe` is supplied),
 * flag conflicts on settled slots even when the reply wording is vague, and never
 * silently overwrite `user_set`.
 */
export function reconcile(
  reply: string,
  items: LedgerItem[],
  claims: RawClaim[],
  probe?: ProbeSlot[],
): { items: LedgerItem[]; conflicts: Conflict[] } {
  const vagueHits = findVagueTerms(reply, getLexicon());
  const hasProbeRun = probe !== undefined;
  const probeBySlot = new Map<string, ProbeSlot>();
  for (const slot of probe ?? []) {
    if (!probeBySlot.has(slot.slot)) probeBySlot.set(slot.slot, slot);
  }

  const verifiedBySlot = new Map<string, VerifiedReplyClaim>();
  for (const claim of claims) {
    const value = claim.value.trim();
    if (!value) continue;
    const evidence = verifyQuote(reply, claim, "reply");
    if (!evidence) continue;
    const vague =
      hasVagueOverlap(evidence.start, evidence.end, vagueHits) ||
      hasAmbiguousPhrase(evidence.quote) ||
      hasAmbiguousPhrase(value);
    const probeSlot = probeBySlot.get(claim.slot);
    const candidate: VerifiedReplyClaim = {
      value,
      evidence,
      vague,
      groundedWithProbe: !vague && hasProbeRun && claimMatchesProbe(value, probeSlot),
    };
    const prev = verifiedBySlot.get(claim.slot);
    if (!prev || candidateRank(candidate) > candidateRank(prev)) {
      verifiedBySlot.set(claim.slot, candidate);
    }
  }

  const conflicts: Conflict[] = [];

  const nextItems = items.map((item): LedgerItem => {
    const incoming = verifiedBySlot.get(item.slot);
    if (!incoming) return item;

    if (item.status === "confirmed" || item.status === "user_set") {
      const existingNorm = normalizeValue(item.value);
      const incomingNorm = normalizeValue(incoming.value);
      if (existingNorm && existingNorm === incomingNorm) {
        return item;
      }
      conflicts.push({
        slot: item.slot,
        existing: item.value ?? "",
        incoming: incoming.value,
        evidence: incoming.evidence,
      });
      return item;
    }

    const probeSlot = probeBySlot.get(item.slot);
    const readings = formatReadings(probeSlot, item.readings);
    const unclearSpread = probeSlot
      ? Math.max(0.25, computeSpread(probeSlot.a, probeSlot.b))
      : Math.max(0.25, item.spread === 1 ? (incoming.vague ? 0.5 : 0.25) : item.spread);

    if (incoming.vague || (hasProbeRun && !incoming.groundedWithProbe)) {
      return {
        ...item,
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: incoming.evidence,
        readings,
        spread: unclearSpread,
      };
    }

    return {
      ...item,
      status: "confirmed",
      confirmedBy: "reply",
      value: incoming.value,
      evidence: incoming.evidence,
      readings,
      spread: 0,
    };
  });

  return { items: nextItems, conflicts };
}
