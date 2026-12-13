// Shared contract between all four members. Owner: janardhan.
// Change only through a request in docs/dev/handoff/<you>.md. See docs/CONTRACTS.md.
import { z } from "zod";

export const MAX_INPUT_CHARS = 4000;

export const ProjectType = z.enum([
  "website",
  "landing_page",
  "ecommerce",
  "mobile_app",
  "branding",
  "content",
  "other",
]);
export const Status = z.enum(["confirmed", "unclear", "missing", "user_set"]);
export const Source = z.enum(["request", "reply"]);

const Span = { start: z.number().int().min(0), end: z.number().int().min(0) };

export const Sentence = z.object({ text: z.string(), ...Span });
export const VagueHit = z.object({ term: z.string(), ...Span });
export const ParsedEntity = z.object({
  kind: z.enum(["date", "number", "currency", "count"]),
  text: z.string(),
  ...Span,
});
export const Evidence = z.object({ quote: z.string().min(1), ...Span, source: Source });

export const SlotDef = z.object({
  id: z.string(),
  label: z.string(),
  criticality: z.number().int().min(1).max(3),
  blocks: z.array(z.string()),
  mergeGroup: z.string().nullable(),
  question: z.object({ friendly: z.string(), formal: z.string() }),
  options: z.array(z.string()),
});
export const DecisionSchema = z.object({
  projectType: ProjectType,
  version: z.number().int(),
  slots: z.array(SlotDef).min(1),
});
export const Lexicon = z.object({
  version: z.number().int(),
  terms: z.array(z.object({ term: z.string(), category: z.string() })),
});

/** Untrusted model output. All fields required so Groq strict mode accepts it. */
export const RawClaim = z.strictObject({
  slot: z.string(),
  value: z.string(),
  quote: z.string(),
  start: z.number().int(),
  end: z.number().int(),
});
export const Reading = z.strictObject({
  value: z.string().nullable(),
  normalized: z.string().nullable(),
  effort: z.number().int().min(1).max(5).nullable(),
  quote: z.string().nullable(),
});
export const ProbeSlot = z.strictObject({ slot: z.string(), a: Reading, b: Reading });

export const LedgerItem = z.object({
  slot: z.string(),
  label: z.string(),
  status: Status,
  confirmedBy: Source.nullable(),
  value: z.string().nullable(),
  evidence: Evidence.nullable(),
  readings: z.object({ A: z.string().nullable(), B: z.string().nullable() }).nullable(),
  spread: z.number().min(0).max(1),
});

export const Question = z.object({
  id: z.string(),
  slots: z.array(z.string()).min(1),
  text: z.object({ friendly: z.string(), formal: z.string() }),
  options: z.array(z.string()),
  priority: z.number().min(0).max(1),
  mustAsk: z.boolean(),
});

export const RejectedClaim = z.object({ slot: z.string(), quote: z.string(), reason: z.string() });

export const AnalyzeRequest = z.object({
  text: z.string().trim().min(1).max(MAX_INPUT_CHARS),
  projectType: ProjectType.optional(),
});
export const AnalyzeResponse = z.object({
  mode: z.enum(["full", "rules_only", "fixture"]),
  projectType: ProjectType,
  items: z.array(LedgerItem),
  vagueHits: z.array(VagueHit),
  questions: z.array(Question),
  rejected: z.array(RejectedClaim),
});

export const ReconcileRequest = z.object({
  reply: z.string().trim().min(1).max(MAX_INPUT_CHARS),
  projectType: ProjectType,
  items: z.array(LedgerItem),
});
export const Conflict = z.object({
  slot: z.string(),
  existing: z.string(),
  incoming: z.string(),
  evidence: Evidence,
});
export const ReconcileResponse = z.object({
  items: z.array(LedgerItem),
  conflicts: z.array(Conflict),
  questions: z.array(Question),
});

export const Brief = z.object({
  fields: z.array(
    z.object({ slot: z.string(), label: z.string(), value: z.string(), status: Status }),
  ),
  checklist: z.array(z.string()),
});

export const ApiError = z.object({ error: z.string() });

export type ProjectType = z.infer<typeof ProjectType>;
export type Status = z.infer<typeof Status>;
export type Source = z.infer<typeof Source>;
export type Sentence = z.infer<typeof Sentence>;
export type VagueHit = z.infer<typeof VagueHit>;
export type ParsedEntity = z.infer<typeof ParsedEntity>;
export type Evidence = z.infer<typeof Evidence>;
export type SlotDef = z.infer<typeof SlotDef>;
export type DecisionSchema = z.infer<typeof DecisionSchema>;
export type Lexicon = z.infer<typeof Lexicon>;
export type RawClaim = z.infer<typeof RawClaim>;
export type Reading = z.infer<typeof Reading>;
export type ProbeSlot = z.infer<typeof ProbeSlot>;
export type LedgerItem = z.infer<typeof LedgerItem>;
export type Question = z.infer<typeof Question>;
export type RejectedClaim = z.infer<typeof RejectedClaim>;
export type AnalyzeRequest = z.infer<typeof AnalyzeRequest>;
export type AnalyzeResponse = z.infer<typeof AnalyzeResponse>;
export type ReconcileRequest = z.infer<typeof ReconcileRequest>;
export type ReconcileResponse = z.infer<typeof ReconcileResponse>;
export type Conflict = z.infer<typeof Conflict>;
export type Brief = z.infer<typeof Brief>;

/** Masked token to original value, e.g. "[EMAIL_1]". Never leaves the browser. */
export type PiiMap = { token: string; original: string }[];
