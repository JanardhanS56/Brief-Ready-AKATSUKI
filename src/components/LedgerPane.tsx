"use client";

import type { LedgerItem, RejectedClaim } from "@/contracts";
import { STATUS_META } from "@/lib/client/labels";

export interface LedgerPaneProps {
  items: LedgerItem[];
  rejected?: RejectedClaim[];
  activeSlot: string | null;
  onActiveSlotChange: (slot: string | null) => void;
}

export function LedgerPane({
  items,
  rejected = [],
  activeSlot,
  onActiveSlotChange,
}: LedgerPaneProps) {
  return (
    <section
      aria-labelledby="ledger-pane-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="border-b border-slate-200 px-4 py-3">
        <h2
          id="ledger-pane-heading"
          className="text-xs font-semibold tracking-wider text-slate-700 uppercase"
        >
          Decision Ledger
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          {items.length} schema decisions checked against exact spans and Reader A vs B readings.
        </p>
      </div>

      <ul className="flex-1 space-y-3 p-4">
        {items.map((item) => {
          const meta = STATUS_META[item.status];
          const isActive = activeSlot === item.slot;
          const hasReadings = Boolean(item.readings && (item.readings.A || item.readings.B));

          return (
            <li
              key={item.slot}
              data-slot={item.slot}
              data-status={item.status}
              tabIndex={0}
              onMouseEnter={() => onActiveSlotChange(item.slot)}
              onMouseLeave={() => onActiveSlotChange(null)}
              onFocus={() => onActiveSlotChange(item.slot)}
              onBlur={() => onActiveSlotChange(null)}
              className={`rounded-lg border border-slate-200 border-l-4 bg-white p-3.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                meta.cardBorderClass
              } ${isActive ? "bg-sky-50/50 ring-2 ring-slate-900" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{item.label}</h3>
                <span
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                >
                  <span aria-hidden="true">{meta.symbol}</span>
                  <span>{meta.label}</span>
                </span>
              </div>

              {item.value && (
                <p className="mt-1.5 text-sm font-medium text-slate-900">{item.value}</p>
              )}

              {item.evidence ? (
                <p className="mt-2 rounded bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
                  <span className="font-medium text-slate-800">
                    Quote ({item.evidence.source === "reply" ? "client reply" : "request"}):
                  </span>{" "}
                  <q className="italic text-slate-900">{item.evidence.quote}</q>
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  No supporting phrase found in the request.
                </p>
              )}

              {hasReadings && item.readings && (
                <div className="mt-2.5 space-y-1.5 rounded-md border border-slate-200 bg-slate-50/80 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 uppercase">
                    <span>Divergence Probe</span>
                    <span className="tabular-nums">Spread: {Math.round(item.spread * 100)}%</span>
                  </div>
                  {item.readings.A && (
                    <p className="text-slate-700">
                      <span className="font-semibold text-slate-900">Reader A (strict):</span>{" "}
                      {item.readings.A}
                    </p>
                  )}
                  {item.readings.B && (
                    <p className="text-slate-700">
                      <span className="font-semibold text-slate-900">Reader B (broad):</span>{" "}
                      {item.readings.B}
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {rejected.length > 0 && (
        <div className="border-t border-slate-200 px-4 py-3">
          <details className="text-xs text-slate-600">
            <summary className="cursor-pointer font-medium text-slate-700">
              Rejected ungrounded claims ({rejected.length})
            </summary>
            <ul className="mt-2 space-y-1.5">
              {rejected.map((claim, idx) => (
                <li key={`${claim.slot}-${idx}`} className="rounded bg-slate-50 p-2">
                  <span className="font-semibold text-slate-800">{claim.slot}:</span>{" "}
                  <q>{claim.quote}</q> — {claim.reason}
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}
