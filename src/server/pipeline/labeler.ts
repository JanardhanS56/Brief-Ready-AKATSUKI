import type {
  DecisionSchema,
  Evidence,
  LedgerItem,
  ProbeSlot,
  RawClaim,
  RejectedClaim,
  Source,
  VagueHit,
} from "@/contracts";
import { computeSpread } from "@/server/llm/probe";
import { verifyQuote } from "./verifier";

export type LabelInput = {
  text: string;
  source: Source;
  schema: DecisionSchema;
  claims: RawClaim[];
  probe: ProbeSlot[];
  vagueHits: VagueHit[];
};

const CURRENCY_EXPAND_RE = /\b(usd|eur|gbp|inr|cad|aud|nzd|sgd|hkd)\s+(\d+(?:\.\d+)?)\s*([km])\b/g;
const CURRENCY_SUFFIX_EXPAND_RE =
  /\b(\d+(?:\.\d+)?)\s*([km])\s+(usd|eur|gbp|inr|cad|aud|nzd|sgd|hkd)\b/g;

function expandCurrencyShorthand(numText: string, suffix: string): string {
  const num = Number(numText);
  if (!Number.isFinite(num)) return `${numText}${suffix}`;
  const multiplier = suffix === "m" ? 1_000_000 : 1_000;
  return String(Math.round(num * multiplier * 100) / 100);
}

/**
 * Canonicalizes benign formatting differences (case, outer quotes/trailing punctuation,
 * thousands commas, underscores/dashes, and equivalent currency symbols/codes)
 * while preserving numbers, ranges, units, and distinct currencies (D-3).
 */
export function normalizeValue(value: string | null): string {
  if (!value) return "";
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/[.,;:!?]+$/g, "")
    .replace(/(?<=\d),(?=\d{3}(?:,\d{3})*(?!\d))/g, "")
    .replace(/(?<=\d),(?=\d{2},\d{3}(?!\d))/g, "")
    .replace(/(?<=\d)\.00(?![.\d])/g, "")
    .replace(/,(?!\d)|(?<!\d),/g, " ")
    .replace(/[\s_\u2010-\u2015\u2212-]+/g, " ")
    .replace(/\$\s*(\d+(?:\.\d+)?(?:\s*[km])?)\s+(cad|aud|nzd|sgd|hkd)\b/g, "$1 $2")
    .replace(/\b(?:us|usd)\s*\$/g, " usd ")
    .replace(/\b(?:ca|cad|c)\s*\$/g, " cad ")
    .replace(/\b(?:au|aud|a)\s*\$/g, " aud ")
    .replace(/\b(?:nz|nzd)\s*\$/g, " nzd ")
    .replace(/\b(?:sg|sgd)\s*\$/g, " sgd ")
    .replace(/\b(?:hk|hkd)\s*\$/g, " hkd ")
    .replace(/\$/g, " usd ")
    .replace(/€/g, " eur ")
    .replace(/£/g, " gbp ")
    .replace(/₹/g, " inr ")
    .replace(/(?:\brs\.?(?=\s*\d)|(?<=\d\s*)rs(?:\.(?=\s|$)|\b))/g, " inr ")
    .replace(/\b(?:us\s+)?dollars?\b/g, " usd ")
    .replace(/\beuros?\b/g, " eur ")
    .replace(/\bpounds?\b/g, " gbp ")
    .replace(/\brupees?\b/g, " inr ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b(usd|eur|gbp|inr|cad|aud|nzd|sgd|hkd)\s+\1\b/g, "$1")
    .replace(CURRENCY_EXPAND_RE, (_, cur: string, num: string, suf: string) => {
      return `${expandCurrencyShorthand(num, suf)} ${cur}`;
    })
    .replace(CURRENCY_SUFFIX_EXPAND_RE, (_, num: string, suf: string, cur: string) => {
      return `${expandCurrencyShorthand(num, suf)} ${cur}`;
    })
    .replace(/\b(usd|eur|gbp|inr|cad|aud|nzd|sgd|hkd)\s+(\d+(?:\.\d+)?)\b/g, "$2 $1")
    .replace(/\b(usd|eur|gbp|inr|cad|aud|nzd|sgd|hkd)(?:\s+\1)+\b/g, "$1")
    .replace(/\b(?:fixed|firm)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function readersAgree(probeSlot: ProbeSlot | undefined): boolean {
  if (!probeSlot) return false;
  const a = normalizeValue(probeSlot.a.normalized);
  const b = normalizeValue(probeSlot.b.normalized);
  return a.length > 0 && b.length > 0 && a === b;
}

/**
 * Checks whether an extracted value matches an agreed Divergence Probe slot.
 * Allows matching either the agreed `normalized` tag or identical `a.value`/`b.value`
 * strings when both readers independently agree (`D-3`).
 */
export function valueMatchesAgreedProbe(
  rawValue: string,
  probeSlot: ProbeSlot | undefined,
): boolean {
  if (!probeSlot || !readersAgree(probeSlot)) return false;
  const claimValue = normalizeValue(rawValue);
  if (claimValue.length === 0) return false;

  if (claimValue === normalizeValue(probeSlot.a.normalized)) {
    return true;
  }

  const aValue = normalizeValue(probeSlot.a.value);
  const bValue = normalizeValue(probeSlot.b.value);
  return aValue.length > 0 && aValue === bValue && claimValue === aValue;
}

function claimMatchesProbe(claim: RawClaim, probeSlot: ProbeSlot | undefined): boolean {
  return valueMatchesAgreedProbe(claim.value, probeSlot);
}

function quoteHasVagueTerm(evidence: Evidence, vagueHits: VagueHit[]): boolean {
  return vagueHits.some((hit) => hit.start < evidence.end && hit.end > evidence.start);
}

function verifyReaderHint(
  text: string,
  probeSlot: ProbeSlot | undefined,
  source: Source,
): Evidence | null {
  if (!probeSlot) return null;
  for (const quote of [probeSlot.a.quote, probeSlot.b.quote]) {
    if (!quote) continue;
    const ev = verifyQuote(text, { quote, start: 0, end: 0 }, source);
    if (ev) return ev;
  }
  return null;
}

function formatReadings(
  probeSlot: ProbeSlot | undefined,
): { A: string | null; B: string | null } | null {
  if (!probeSlot) return null;
  if (probeSlot.a.value === null && probeSlot.b.value === null) return null;
  return { A: probeSlot.a.value, B: probeSlot.b.value };
}

function unclearSpread(probeSlot: ProbeSlot | undefined): number {
  if (!probeSlot) return 0.25;
  return Math.max(0.25, computeSpread(probeSlot.a, probeSlot.b));
}

function missingSpread(probeSlot: ProbeSlot | undefined): number {
  if (!probeSlot || probeSlot.a.effort == null || probeSlot.b.effort == null) return 1;
  return computeSpread(probeSlot.a, probeSlot.b);
}

type VerifiedCandidate = {
  claim: RawClaim;
  evidence: Evidence;
  vague: boolean;
  groundedWithProbe: boolean;
};

function candidateRank(c: VerifiedCandidate): number {
  if (!c.vague && c.groundedWithProbe) return 2;
  if (!c.vague) return 1;
  return 0;
}

/** Stage 6, docs/PIPELINE.md flowchart. Code decides every label; never the model. */
export function labelSlots(input: LabelInput): { items: LedgerItem[]; rejected: RejectedClaim[] } {
  const claimsBySlot = new Map<string, RawClaim[]>();
  for (const claim of input.claims) {
    const list = claimsBySlot.get(claim.slot);
    if (list) list.push(claim);
    else claimsBySlot.set(claim.slot, [claim]);
  }

  const probeBySlot = new Map<string, ProbeSlot>();
  for (const slot of input.probe) {
    if (!probeBySlot.has(slot.slot)) probeBySlot.set(slot.slot, slot);
  }

  const rejected: RejectedClaim[] = [];

  const items = input.schema.slots.map((slotDef): LedgerItem => {
    const slotClaims = claimsBySlot.get(slotDef.id) ?? [];
    const probeSlot = probeBySlot.get(slotDef.id);
    const readings = formatReadings(probeSlot);

    let verified: VerifiedCandidate | null = null;
    for (const claim of slotClaims) {
      if (!claim.value.trim() || !claim.quote.trim()) continue;
      const evidence = verifyQuote(input.text, claim, input.source);
      if (!evidence) {
        rejected.push({
          slot: slotDef.id,
          quote: claim.quote,
          reason: "Quote is not an exact span of the source text",
        });
        continue;
      }
      const vague = quoteHasVagueTerm(evidence, input.vagueHits);
      const candidate: VerifiedCandidate = {
        claim,
        evidence,
        vague,
        groundedWithProbe: !vague && claimMatchesProbe(claim, probeSlot),
      };
      if (!verified || candidateRank(candidate) > candidateRank(verified)) {
        verified = candidate;
      }
    }

    if (verified) {
      if (verified.vague) {
        return {
          slot: slotDef.id,
          label: slotDef.label,
          status: "unclear",
          confirmedBy: null,
          value: null,
          evidence: verified.evidence,
          readings,
          spread: unclearSpread(probeSlot),
        };
      }

      if (verified.groundedWithProbe) {
        return {
          slot: slotDef.id,
          label: slotDef.label,
          status: "confirmed",
          confirmedBy: input.source,
          value: verified.claim.value,
          evidence: verified.evidence,
          readings,
          spread: 0,
        };
      }

      return {
        slot: slotDef.id,
        label: slotDef.label,
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: verified.evidence,
        readings,
        spread: unclearSpread(probeSlot),
      };
    }

    const hintEvidence = verifyReaderHint(input.text, probeSlot, input.source);
    if (hintEvidence) {
      return {
        slot: slotDef.id,
        label: slotDef.label,
        status: "unclear",
        confirmedBy: null,
        value: null,
        evidence: hintEvidence,
        readings,
        spread: unclearSpread(probeSlot),
      };
    }

    return {
      slot: slotDef.id,
      label: slotDef.label,
      status: "missing",
      confirmedBy: null,
      value: null,
      evidence: null,
      readings,
      spread: missingSpread(probeSlot),
    };
  });

  return { items, rejected };
}
