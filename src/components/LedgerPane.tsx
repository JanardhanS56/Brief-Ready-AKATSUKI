"use client";

import { useState } from "react";
import type { LedgerItem, RejectedClaim, Status } from "@/contracts";
import type { LedgerHistory } from "@/lib/client/ledger-state";
import { ChevronDownIcon, PencilIcon, RotateIcon, SlotIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";

export interface LedgerPaneProps {
  items: LedgerItem[];
  history?: LedgerHistory;
  rejected?: RejectedClaim[];
  activeSlot: string | null;
  onActiveSlotChange: (slot: string | null) => void;
  onEditItem?: (slot: string, nextValue: string) => void;
  onRevertItem?: (slot: string) => void;
}

type StatusFilter = "all" | Status;

function pickInitialExpandedSlot(items: LedgerItem[]): string | null {
  const firstUnclear = items.find((item) => item.status === "unclear");
  if (firstUnclear) return firstUnclear.slot;
  return items[0]?.slot ?? null;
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
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [expandedSlots, setExpandedSlots] = useState<Set<string>>(() => {
    const initial = pickInitialExpandedSlot(items);
    return initial ? new Set([initial]) : new Set();
  });
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState("");

  const filteredItems = filter === "all" ? items : items.filter((item) => item.status === filter);

  function toggleSlot(slot: string) {
    setExpandedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(slot)) next.delete(slot);
      else next.add(slot);
      return next;
    });
  }

  function startEditing(item: LedgerItem) {
    setExpandedSlots((prev) => {
      const next = new Set(prev);
      next.add(item.slot);
      return next;
    });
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
    <section aria-labelledby="ledger-pane-heading" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="ledger-pane-heading"
          className="text-[22px] leading-tight font-extrabold tracking-[-0.025em] text-[var(--heading)] sm:text-[24px]"
        >
          Decision ledger
        </h2>

        <div className="relative">
          <label htmlFor="ledger-status-filter" className="sr-only">
            Filter decisions by status
          </label>
          <select
            id="ledger-status-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as StatusFilter)}
            className="h-8 appearance-none rounded-[7px] border border-transparent bg-transparent pr-6 pl-2 text-right text-sm font-semibold text-[var(--heading)] transition hover:border-[var(--border)] hover:bg-[var(--surface-hover)] focus:border-[var(--focus-ring)] focus:bg-[var(--surface)] focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="unclear">Unclear</option>
            <option value="missing">Missing</option>
            <option value="user_set">Builder decisions</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-1 h-4 w-4 -translate-y-1/2 text-[var(--heading)]" />
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="mt-3 rounded-[10px] border border-dashed border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
          <p className="font-semibold text-[var(--heading)]">No decisions match this filter</p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-2 text-xs font-semibold text-[var(--primary-text)] underline underline-offset-2 hover:text-[var(--primary-deep)]"
          >
            Show all {items.length} decisions
          </button>
        </div>
      ) : (
        <ul className="mt-3.5 space-y-2.5">
          {filteredItems.map((item) => {
            const isActive = activeSlot === item.slot;
            const isEditing = editingSlot === item.slot;
            const isExpanded = isEditing || expandedSlots.has(item.slot);
            const canRevert = item.status === "user_set" && Boolean(history[item.slot]);
            const hasReadings = Boolean(item.readings && (item.readings.A || item.readings.B));
            const spreadPct = Math.round(item.spread * 100);
            const panelId = `ledger-panel-${item.slot}`;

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
                className={`overflow-hidden rounded-[10px] border bg-[var(--surface)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                  isActive
                    ? "border-[var(--primary)] shadow-[0_0_0_1px_var(--primary),0_6px_16px_rgb(var(--shadow-color)/0.08)]"
                    : "border-[var(--border)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.04)]"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  onClick={() => toggleSlot(item.slot)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[var(--surface-secondary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <SlotIcon
                      slot={item.slot}
                      className="h-[18px] w-[18px] shrink-0 text-[var(--heading)]"
                    />
                    <span className="truncate text-[15px] font-bold tracking-[-0.015em] text-[var(--heading)]">
                      {item.label}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-center gap-2">
                    {item.confirmedBy === "reply" && (
                      <span className="hidden rounded-[5px] border border-[var(--border)] bg-[var(--primary-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--primary-deep)] sm:inline-flex">
                        From reply
                      </span>
                    )}
                    <StatusBadge status={item.status} />
                    <ChevronDownIcon
                      className={`h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-200 ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </span>
                </button>

                {isExpanded && (
                  <div
                    id={panelId}
                    className="border-t border-[var(--border-soft)] bg-[var(--surface)] px-4 pt-3 pb-3.5"
                  >
                    <div className="rounded-[9px] border border-[var(--border-soft)] bg-[var(--surface-secondary)] p-3">
                      {item.confirmedBy === "reply" && (
                        <div className="mb-2 sm:hidden">
                          <span className="inline-flex rounded-[5px] border border-[var(--border)] bg-[var(--primary-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--primary-deep)]">
                            From reply
                          </span>
                        </div>
                      )}

                      {item.value && (
                        <p className="mb-2 text-sm font-bold text-[var(--heading)]">{item.value}</p>
                      )}

                      {/* Quote + spread row */}
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        {item.evidence ? (
                          <p className="text-[14px] text-[var(--heading)]">
                            {item.evidence.source === "reply" && (
                              <span className="mr-1.5 text-xs font-semibold text-[var(--primary-text)]">
                                From reply:
                              </span>
                            )}
                            <q className="italic">{item.evidence.quote}</q>
                          </p>
                        ) : (
                          <p className="text-[13px] text-[var(--text-muted)]">
                            No supporting phrase found in the request.
                          </p>
                        )}

                        {hasReadings && (
                          <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                            {spreadPct}% spread
                          </span>
                        )}
                      </div>

                      {/* Reader A / B rows */}
                      {hasReadings && item.readings && (
                        <div className="mt-2.5 divide-y divide-[var(--border-soft)] border-t border-[var(--border-soft)]">
                          {item.readings.A && (
                            <div className="flex items-center justify-between gap-2.5 py-2.5">
                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] bg-[var(--surface-muted)] text-xs font-extrabold text-[var(--heading)]"
                                >
                                  A
                                </span>
                                <span className="min-w-0 text-[13.5px] leading-snug font-medium break-words text-[var(--text)]">
                                  {item.readings.A}
                                </span>
                              </div>
                              {onEditItem && item.status !== "confirmed" && (
                                <button
                                  type="button"
                                  aria-label={`Use A — Reader A (${item.readings.A}) for ${item.label}`}
                                  onClick={() => onEditItem(item.slot, item.readings!.A!)}
                                  className="shrink-0 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-bold whitespace-nowrap text-[var(--heading)] transition hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                                >
                                  Use A
                                </button>
                              )}
                            </div>
                          )}

                          {item.readings.B && (
                            <div className="flex items-center justify-between gap-2.5 py-2.5">
                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] bg-[var(--surface-muted)] text-xs font-extrabold text-[var(--heading)]"
                                >
                                  B
                                </span>
                                <span className="min-w-0 text-[13.5px] leading-snug font-medium break-words text-[var(--text)]">
                                  {item.readings.B}
                                </span>
                              </div>
                              {onEditItem && item.status !== "confirmed" && (
                                <button
                                  type="button"
                                  aria-label={`Use B — Reader B (${item.readings.B}) for ${item.label}`}
                                  onClick={() => onEditItem(item.slot, item.readings!.B!)}
                                  className="shrink-0 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-bold whitespace-nowrap text-[var(--heading)] transition hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                                >
                                  Use B
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Builder decision controls */}
                      {(onEditItem || canRevert) && (
                        <div className="mt-2 border-t border-[var(--border-soft)] pt-2.5">
                          {isEditing ? (
                            <form
                              className="space-y-2.5"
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
                              <label
                                htmlFor={`builder-decision-${item.slot}`}
                                className="block text-xs font-semibold text-[var(--heading)]"
                              >
                                Builder decision for {item.label}
                                <input
                                  id={`builder-decision-${item.slot}`}
                                  name={`builder-decision-${item.slot}`}
                                  type="text"
                                  autoFocus
                                  value={draftValue}
                                  onChange={(e) => setDraftValue(e.target.value)}
                                  placeholder={`Enter ${item.label.toLowerCase()}…`}
                                  className="mt-1.5 h-9 w-full rounded-[7px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20 focus:outline-none"
                                />
                              </label>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="submit"
                                  disabled={!draftValue.trim()}
                                  className="rounded-[7px] bg-[var(--builder)] px-3 py-1.5 text-xs font-bold text-white transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--builder)] disabled:bg-[#9183b8]"
                                >
                                  Save Builder decision
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingSlot(null)}
                                  className="rounded-[7px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--heading)]"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex flex-wrap items-center gap-3">
                              {onEditItem && (
                                <button
                                  type="button"
                                  aria-label={`${
                                    item.status === "user_set" ? "Edit" : "Set"
                                  } Builder decision for ${item.label}`}
                                  onClick={() => startEditing(item)}
                                  className="inline-flex items-center gap-1.5 rounded-[6px] px-1 py-0.5 text-[13px] font-bold text-[var(--primary-text)] transition hover:text-[var(--primary-deep)] hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                                >
                                  <PencilIcon className="h-3.5 w-3.5" />
                                  <span>
                                    {item.status === "user_set"
                                      ? "Edit decision"
                                      : "Set builder decision"}
                                  </span>
                                </button>
                              )}
                              {canRevert && onRevertItem && (
                                <button
                                  type="button"
                                  aria-label={`Revert ${item.label} to previous status`}
                                  onClick={() => onRevertItem(item.slot)}
                                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--builder-border)] bg-[var(--builder-bg)] px-2.5 py-1 text-xs font-bold text-[var(--builder)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--builder)]"
                                >
                                  <RotateIcon className="h-3 w-3" />
                                  <span>Revert</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {rejected.length > 0 && (
        <details className="mt-3.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
          <summary className="cursor-pointer font-semibold text-[var(--heading)]">
            Rejected ungrounded claims ({rejected.length})
          </summary>
          <ul className="mt-2 space-y-1.5 border-t border-[var(--border-soft)] pt-2">
            {rejected.map((claim, idx) => (
              <li
                key={`${claim.slot}-${idx}`}
                className="rounded-[6px] bg-[var(--surface)] px-2.5 py-1.5"
              >
                <span className="font-bold text-[var(--heading)]">{claim.slot}:</span>{" "}
                <q className="italic">{claim.quote}</q> — {claim.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
