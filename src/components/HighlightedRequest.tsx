"use client";

import type { LedgerItem, VagueHit } from "@/contracts";
import { buildHighlightSegments, type HighlightSegment } from "@/lib/client/highlights";

export interface HighlightedRequestProps {
  text: string;
  items: LedgerItem[];
  vagueHits: VagueHit[];
  activeSlot: string | null;
  onActiveSlotChange: (slot: string | null) => void;
}

function getSegmentStyle(seg: HighlightSegment, isActive: boolean): string {
  if (isActive) {
    return "rounded-xs bg-sky-200 px-0.5 font-semibold text-slate-950 ring-2 ring-slate-900";
  }

  const hasUnclear = seg.statuses.includes("unclear") || seg.vagueTerms.length > 0;
  const hasConfirmed = seg.statuses.includes("confirmed") || seg.statuses.includes("user_set");

  if (hasUnclear && hasConfirmed) {
    return "rounded-xs border-b-2 border-dashed border-amber-700 bg-amber-100/90 px-0.5 text-slate-950";
  }
  if (hasUnclear) {
    return "rounded-xs border-b-2 border-amber-600 bg-amber-100 px-0.5 text-slate-950";
  }
  if (hasConfirmed) {
    return "rounded-xs border-b-2 border-emerald-600 bg-emerald-100 px-0.5 text-slate-950";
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
    <section
      aria-labelledby="original-pane-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="border-b border-slate-200 px-4 py-3">
        <h2
          id="original-pane-heading"
          className="text-xs font-semibold tracking-wider text-slate-700 uppercase"
        >
          Original Request
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Hover or focus any ledger item to highlight its exact phrase here.
        </p>
      </div>

      <div className="flex-1 space-y-4 p-4">
        <div
          data-testid="highlighted-request-text"
          className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900"
        >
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
                className={`${getSegmentStyle(seg, isActive)} transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900`}
              >
                {seg.text}
              </mark>
            );
          })}
        </div>

        <div
          aria-label="Highlight legend"
          className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-xs border-b-2 border-emerald-600 bg-emerald-100"
            />
            <span>Confirmed quote</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-xs border-b-2 border-amber-600 bg-amber-100"
            />
            <span>Vague / unclear phrase</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-xs bg-sky-200 ring-2 ring-slate-900"
            />
            <span>Active item</span>
          </span>
        </div>
      </div>
    </section>
  );
}
