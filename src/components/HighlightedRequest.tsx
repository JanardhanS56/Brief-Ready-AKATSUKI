"use client";

import type { LedgerItem, VagueHit } from "@/contracts";
import { buildHighlightSegments, type HighlightSegment } from "@/lib/client/highlights";
import { InfoIcon } from "./Icons";

export interface HighlightedRequestProps {
  text: string;
  items: LedgerItem[];
  vagueHits: VagueHit[];
  activeSlot: string | null;
  onActiveSlotChange: (slot: string | null) => void;
}

function getSegmentStyle(seg: HighlightSegment, isActive: boolean): string {
  if (isActive) {
    return "rounded-[4px] bg-[var(--highlight-active)] px-0.5 text-[var(--heading)] ring-2 ring-[var(--primary)]";
  }

  const hasUnclear = seg.statuses.includes("unclear") || seg.vagueTerms.length > 0;
  const hasConfirmed = seg.statuses.includes("confirmed") || seg.statuses.includes("user_set");

  if (hasUnclear && hasConfirmed) {
    return "rounded-[4px] border-b-2 border-dashed border-[#c7951c] bg-[var(--highlight-unclear)] px-0.5 text-[var(--heading)]";
  }
  if (hasUnclear) {
    return "rounded-[4px] bg-[var(--highlight-unclear)] px-0.5 text-[var(--heading)]";
  }
  if (hasConfirmed) {
    return "rounded-[4px] bg-[var(--highlight-confirmed)] px-0.5 text-[var(--heading)]";
  }
  return "";
}

function describeSegment(
  seg: HighlightSegment,
  labelBySlot: Map<string, string>,
): string | undefined {
  const parts: string[] = [];
  if (seg.slots.length > 0) {
    parts.push(seg.slots.map((s) => labelBySlot.get(s) ?? s).join(", "));
  }
  if (seg.vagueTerms.length > 0) {
    parts.push(`Vague wording: ${seg.vagueTerms.join(", ")}`);
  }
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

export function HighlightedRequest({
  text,
  items,
  vagueHits,
  activeSlot,
  onActiveSlotChange,
}: HighlightedRequestProps) {
  const segments = buildHighlightSegments(text, items, vagueHits);
  const labelBySlot = new Map(items.map((item) => [item.slot, item.label]));

  return (
    <section aria-labelledby="original-pane-heading" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="original-pane-heading"
          className="text-[11px] font-bold tracking-[0.09em] text-[var(--text-secondary)] uppercase"
        >
          Original Request
        </h2>

        <details className="group relative">
          <summary className="inline-flex list-none items-center gap-1 rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--heading)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
            <InfoIcon className="h-3.5 w-3.5" />
            <span>Highlights</span>
          </summary>
          <div
            aria-label="Highlight legend"
            className="mt-2 flex flex-wrap items-center gap-3 rounded-[9px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text-secondary)] shadow-[0_6px_18px_rgb(var(--shadow-color)/0.1)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-[3px] border border-[var(--confirmed-border)] bg-[var(--highlight-confirmed)]"
              />
              <span>Confirmed quote</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-[3px] border border-[var(--unclear-border)] bg-[var(--highlight-unclear)]"
              />
              <span>Vague / unclear phrase</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-[3px] bg-[var(--highlight-active)] ring-1 ring-[var(--primary)]"
              />
              <span>Active item</span>
            </span>
          </div>
        </details>
      </div>

      <div
        data-testid="highlighted-request-text"
        className="mt-2.5 max-w-[68ch] text-[19px] leading-[1.48] font-medium tracking-[-0.015em] break-words whitespace-pre-wrap text-[var(--heading)] sm:text-[22px]"
      >
        <span aria-hidden="true" className="text-[var(--text-secondary)]">
          “
        </span>
        {segments.map((seg) => {
          const isHighlighted = seg.slots.length > 0 || seg.vagueTerms.length > 0;
          if (!isHighlighted) {
            return <span key={`${seg.start}-${seg.end}`}>{seg.text}</span>;
          }

          const isActive = activeSlot !== null && seg.slots.includes(activeSlot);
          const primarySlot = seg.slots[0] ?? null;
          const description = describeSegment(seg, labelBySlot);

          return (
            <mark
              key={`${seg.start}-${seg.end}`}
              data-slots={seg.slots.join(",")}
              data-active={isActive ? "true" : "false"}
              tabIndex={primarySlot ? 0 : undefined}
              aria-label={description}
              title={description}
              onMouseEnter={() => {
                if (primarySlot) onActiveSlotChange(primarySlot);
              }}
              onMouseLeave={() => {
                if (primarySlot) onActiveSlotChange(null);
              }}
              onFocus={() => {
                if (primarySlot) onActiveSlotChange(primarySlot);
              }}
              onBlur={() => {
                if (primarySlot) onActiveSlotChange(null);
              }}
              className={`${getSegmentStyle(seg, isActive)} transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]`}
            >
              {seg.text}
            </mark>
          );
        })}
        <span aria-hidden="true" className="text-[var(--text-secondary)]">
          ”
        </span>
      </div>
    </section>
  );
}
