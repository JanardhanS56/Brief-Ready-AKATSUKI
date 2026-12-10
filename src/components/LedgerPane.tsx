"use client";

import { useState } from "react";
import type { LedgerItem, RejectedClaim } from "@/contracts";
import { STATUS_META } from "@/lib/client/labels";
import type { LedgerHistory } from "@/lib/client/ledger-state";

export interface LedgerPaneProps {
  items: LedgerItem[];
  history?: LedgerHistory;
  rejected?: RejectedClaim[];
  activeSlot: string | null;
  onActiveSlotChange: (slot: string | null) => void;
  onEditItem?: (slot: string, nextValue: string) => void;
  onRevertItem?: (slot: string) => void;
}

export function LedgerPane({
  items,
  history = {},
  rejected = [],
  activeSlot,
  onActiveSlotChange,
  onEditItem,
  onRevertItem,
}: LedgerPaneProps) {
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState("");

  function startEditing(item: LedgerItem) {
    setEditingSlot(item.slot);
    setDraftValue(item.value ?? item.readings?.A ?? "");
  }

  function commitEdit(slot: string) {
    if (draftValue.trim() && onEditItem) {
      onEditItem(slot, draftValue.trim());
    }
    setEditingSlot(null);
    setDraftValue("");
  }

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
        <p className="mt-0.5 text-xs text-slate-600">
          {items.length} schema decisions checked against exact spans and Reader A vs B readings.
        </p>
      </div>

      <ul className="flex-1 space-y-3 p-4">
        {items.map((item) => {
          const meta = STATUS_META[item.status];
          const isActive = activeSlot === item.slot;
          const isEditing = editingSlot === item.slot;
          const canRevert = item.status === "user_set" && Boolean(history[item.slot]);
          const hasReadings = Boolean(item.readings && (item.readings.A || item.readings.B));

          return (
            <li
              key={item.slot}
              data-slot={item.slot}
              data-status={item.status}
              aria-current={isActive ? "true" : undefined}
              tabIndex={0}
              onMouseEnter={() => onActiveSlotChange(item.slot)}
              onMouseLeave={() => onActiveSlotChange(null)}
              onFocus={() => onActiveSlotChange(item.slot)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  onActiveSlotChange(null);
                }
              }}
              className={`rounded-lg border border-slate-200 border-l-4 bg-white p-3.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                meta.cardBorderClass
              } ${isActive ? "bg-sky-50/50 ring-2 ring-slate-900" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{item.label}</h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.confirmedBy === "reply" && (
                    <span className="inline-flex items-center rounded border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-900">
                      From reply
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                  >
                    <span aria-hidden="true">{meta.symbol}</span>
                    <span>{meta.label}</span>
                  </span>
                </div>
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
                <p className="mt-2 text-xs text-slate-600">
                  No supporting phrase found in the request.
                </p>
              )}

              {hasReadings && item.readings && (
                <div className="mt-2.5 space-y-1.5 rounded-md border border-slate-200 bg-slate-50/80 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-700 uppercase">
                    <span>Divergence Probe</span>
                    <span className="tabular-nums">Spread: {Math.round(item.spread * 100)}%</span>
                  </div>
                  {item.readings.A && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-slate-700">
                      <p>
                        <span className="font-semibold text-slate-900">Reader A (strict):</span>{" "}
                        {item.readings.A}
                      </p>
                      {onEditItem && item.status !== "confirmed" && (
                        <button
                          type="button"
                          aria-label={`Use Reader A (${item.readings.A}) for ${item.label}`}
                          onClick={() => onEditItem(item.slot, item.readings!.A!)}
                          className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                        >
                          Use A
                        </button>
                      )}
                    </div>
                  )}
                  {item.readings.B && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-slate-700">
                      <p>
                        <span className="font-semibold text-slate-900">Reader B (broad):</span>{" "}
                        {item.readings.B}
                      </p>
                      {onEditItem && item.status !== "confirmed" && (
                        <button
                          type="button"
                          aria-label={`Use Reader B (${item.readings.B}) for ${item.label}`}
                          onClick={() => onEditItem(item.slot, item.readings!.B!)}
                          className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                        >
                          Use B
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {(onEditItem || canRevert) && (
                <div className="mt-3 border-t border-slate-100 pt-2.5">
                  {isEditing ? (
                    <form
                      className="space-y-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitEdit(item.slot);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          setEditingSlot(null);
                        }
                      }}
                    >
                      <label className="block text-xs font-medium text-slate-700">
                        Builder decision for {item.label}
                        <input
                          type="text"
                          autoFocus
                          value={draftValue}
                          onChange={(e) => setDraftValue(e.target.value)}
                          placeholder={`Enter ${item.label.toLowerCase()}…`}
                          className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={!draftValue.trim()}
                          className="rounded-md bg-indigo-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-800 disabled:bg-slate-600 disabled:text-slate-100"
                        >
                          Save Builder decision
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSlot(null)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {onEditItem && (
                        <button
                          type="button"
                          aria-label={`${
                            item.status === "user_set" ? "Edit" : "Set"
                          } Builder decision for ${item.label}`}
                          onClick={() => startEditing(item)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                        >
                          {item.status === "user_set" ? "Edit decision" : "Set Builder decision"}
                        </button>
                      )}
                      {canRevert && onRevertItem && (
                        <button
                          type="button"
                          aria-label={`Revert ${item.label} to previous status`}
                          onClick={() => onRevertItem(item.slot)}
                          className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-900 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-900"
                        >
                          Revert
                        </button>
                      )}
                    </div>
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
