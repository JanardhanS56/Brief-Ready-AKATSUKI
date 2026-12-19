import type { DecisionSchema, LedgerItem, Question, SlotDef } from "@/contracts";

const MAX_QUESTIONS = 7;

interface Candidate {
  item: LedgerItem;
  slotDef: SlotDef;
  score: number;
  options: string[];
}

const MAX_READING_OPTION_CHARS = 40;

function resolveOptions(item: LedgerItem, slotDef: SlotDef): string[] {
  if (item.status === "unclear" && item.readings) {
    const readingOptions = [item.readings.A, item.readings.B]
      .filter((r): r is string => Boolean(r && r.trim().length > 0))
      .map((r) => r.replace(/\s+/g, " ").trim());
    const unique = Array.from(new Set(readingOptions));
    const allConcise = unique.every((opt) => opt.length <= MAX_READING_OPTION_CHARS);
    if (
      allConcise &&
      (unique.length >= 2 || (unique.length === 1 && slotDef.options.length === 0))
    ) {
      return unique;
    }
  }
  return slotDef.options;
}

function formatQuestionText(primary: Candidate): { friendly: string; formal: string } {
  const quote = primary.item.evidence?.quote?.replace(/\s+/g, " ").trim();
  if (primary.item.status === "unclear" && quote && quote.length >= 2 && quote.length <= 40) {
    const cleanQuote = quote.replace(/"/g, "'");
    return {
      friendly: `You mentioned "${cleanQuote}" — ${primary.slotDef.question.friendly}`,
      formal: `Regarding "${cleanQuote}": ${primary.slotDef.question.formal}`,
    };
  }
  return primary.slotDef.question;
}

/**
 * Stage 7: Scores Unclear and Missing items, merges by mergeGroup,
 * normalizes priority, and returns the top 5-7 questions.
 */
export function compileQuestions(items: LedgerItem[], schema: DecisionSchema): Question[] {
  const slotMap = new Map<string, SlotDef>(schema.slots.map((s) => [s.id, s]));

  const candidates: Candidate[] = [];
  for (const item of items) {
    if (item.status !== "unclear" && item.status !== "missing") continue;
    const slotDef = slotMap.get(item.slot);
    if (!slotDef) continue;

    const score = slotDef.criticality * item.spread * (1 + slotDef.blocks.length);
    candidates.push({
      item,
      slotDef,
      score,
      options: resolveOptions(item, slotDef),
    });
  }

  if (candidates.length === 0) return [];

  const groups = new Map<string, Candidate[]>();
  for (const candidate of candidates) {
    const key = candidate.slotDef.mergeGroup ?? candidate.item.slot;
    const list = groups.get(key) ?? [];
    list.push(candidate);
    groups.set(key, list);
  }

  const compiled = Array.from(groups.entries()).map(([key, group]) => {
    group.sort((a, b) => b.score - a.score);
    const primary = group[0]!;
    const score = primary.score;
    const slots = group.map((g) => g.item.slot);
    const mustAsk = group.some((g) => g.slotDef.criticality === 3);

    return {
      id: `q_${key}`,
      slots,
      text: formatQuestionText(primary),
      options: primary.options,
      score,
      mustAsk,
    };
  });

  compiled.sort((a, b) => b.score - a.score);
  const top = compiled.slice(0, MAX_QUESTIONS);
  const maxScore = top[0]?.score ?? 0;

  return top.map(({ score, ...rest }) => ({
    ...rest,
    priority: maxScore > 0 ? Math.min(1, Math.max(0, score / maxScore)) : 0,
  }));
}
