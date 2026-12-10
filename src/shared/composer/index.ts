import type { Brief, LedgerItem } from "@/contracts";

export const TBC = "To be confirmed";
export const BUILDER_TAG = "(Builder decision)";

const CHECKLIST_TEMPLATES: Record<string, (value: string) => string> = {
  deliverable: (v) => `Deliver ${v}`,
  pages: (v) => `Build pages / sections: ${v}`,
  features: (v) => `Implement features: ${v}`,
  integrations: (v) => `Set up integrations: ${v}`,
  platform: (v) => `Configure platform / CMS: ${v}`,
  hosting: (v) => `Configure hosting & domain: ${v}`,
  design_reference: (v) => `Follow design reference: ${v}`,
  content_owner: (v) => `Content ownership: ${v}`,
  revisions: (v) => `Include revisions: ${v}`,
  acceptance: (v) => `Meet acceptance criteria: ${v}`,
  deadline: (v) => `Target delivery: ${v}`,
};

const SKIP_CHECKLIST_SLOTS = new Set(["purpose", "visual_style", "budget"]);

function formatSettledValue(item: LedgerItem): string {
  const raw = item.value?.trim() ?? "";
  if (!raw) return TBC;
  if (item.status === "user_set") {
    return raw.endsWith(BUILDER_TAG) ? raw : `${raw} ${BUILDER_TAG}`;
  }
  return raw;
}

function toChecklistLine(item: LedgerItem): string | null {
  if (item.status !== "confirmed" && item.status !== "user_set") return null;
  if (SKIP_CHECKLIST_SLOTS.has(item.slot)) return null;
  const raw = item.value?.trim();
  if (!raw) return null;

  const base = CHECKLIST_TEMPLATES[item.slot]?.(raw) ?? `${item.label}: ${raw}`;
  return item.status === "user_set" ? `${base} ${BUILDER_TAG}` : base;
}

/**
 * Stage 8. Template-only brief composer: only `confirmed` and `user_set` values
 * appear; unresolved items always read "To be confirmed"; `user_set` items are
 * marked as Builder decisions; checklist derives strictly from settled items.
 */
export function composeBrief(items: LedgerItem[]): Brief {
  const fields = items.map((item) => {
    const settled = item.status === "confirmed" || item.status === "user_set";
    return {
      slot: item.slot,
      label: item.label,
      value: settled ? formatSettledValue(item) : TBC,
      status: item.status,
    };
  });

  const checklist = items.map(toChecklistLine).filter((line): line is string => line !== null);

  return { fields, checklist };
}

export function formatBriefMarkdown(brief: Brief): string {
  const lines = ["## Project Brief", ""];
  for (const field of brief.fields) {
    lines.push(`- **${field.label}:** ${field.value}`);
  }
  if (brief.checklist.length > 0) {
    lines.push("", "## Delivery Checklist", "");
    for (const item of brief.checklist) {
      lines.push(`- [ ] ${item}`);
    }
  }
  return lines.join("\n");
}

export function formatBriefPlain(brief: Brief): string {
  const lines = ["PROJECT BRIEF", ""];
  for (const field of brief.fields) {
    lines.push(`${field.label}: ${field.value}`);
  }
  if (brief.checklist.length > 0) {
    lines.push("", "DELIVERY CHECKLIST", "");
    for (const item of brief.checklist) {
      lines.push(`[ ] ${item}`);
    }
  }
  return lines.join("\n");
}
