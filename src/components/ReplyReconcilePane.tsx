"use client";

import { useId } from "react";
import { type Conflict, type LedgerItem, MAX_INPUT_CHARS } from "@/contracts";
import { CheckIcon, LockIcon, ReplyIcon } from "./Icons";

export interface ReplyReconcilePaneProps {
  replyText: string;
  loading: boolean;
  error: string | null;
  items: LedgerItem[];
  conflicts: Conflict[];
  promotedCount: number | null;
  onReplyTextChange: (next: string) => void;
  onReconcile: () => void;
  onKeepExisting: (slot: string) => void;
  onAcceptReply: (conflict: Conflict) => void;
}

export function ReplyReconcilePane({
  replyText,
  loading,
  error,
  items,
  conflicts,
  promotedCount,
  onReplyTextChange,
  onReconcile,
  onKeepExisting,
  onAcceptReply,
}: ReplyReconcilePaneProps) {
  const textareaId = useId();
  const labelBySlot = new Map(items.map((i) => [i.slot, i.label]));
  const isEmpty = replyText.trim().length === 0;
  const isOverLimit = replyText.length > MAX_INPUT_CHARS;
  const isNearLimit = replyText.length >= Math.floor(MAX_INPUT_CHARS * 0.9);

  return (
    <section aria-labelledby={`${textareaId}-heading`} className="stationery-card p-5 sm:p-7">
      <div>
        <h2
          id={`${textareaId}-heading`}
          className="text-[22px] leading-tight font-extrabold tracking-[-0.025em] text-[var(--heading)] sm:text-[24px]"
        >
          Client reply
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Paste your client’s follow-up message to update the brief.
        </p>
      </div>

      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!loading && !isEmpty && !isOverLimit) {
            onReconcile();
          }
        }}
      >
        <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 pt-2.5 pb-1.5 transition focus-within:border-[var(--focus-ring)] focus-within:bg-[var(--surface)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20">
          <label htmlFor={textareaId} className="sr-only">
            Client reply message
          </label>
          <textarea
            id={textareaId}
            rows={4}
            maxLength={MAX_INPUT_CHARS}
            value={replyText}
            onChange={(e) => onReplyTextChange(e.target.value)}
            placeholder="Paste the client’s reply here..."
            className="block min-h-[104px] w-full resize-y border-0 bg-transparent text-[15px] leading-[1.6] text-[var(--text)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
          />
          <div className="flex justify-end pt-1">
            <span
              className={`text-xs font-medium tabular-nums ${
                isOverLimit
                  ? "text-[var(--missing)]"
                  : isNearLimit
                    ? "text-[var(--unclear)]"
                    : "text-[var(--text-muted)]"
              }`}
            >
              {replyText.length} / {MAX_INPUT_CHARS}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <LockIcon className="h-3.5 w-3.5 shrink-0" />
            <span>
              Supported personal details are masked in your browser before sending to{" "}
              <code className="font-mono text-[11px]">/api/reconcile</code>.
            </span>
          </p>

          <button
            type="submit"
            disabled={loading || isEmpty || isOverLimit}
            aria-busy={loading}
            className="inline-flex h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-[9px] bg-[var(--primary)] px-5 text-sm font-bold text-[var(--text-inverse)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.14)] transition hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[#5c8d87] disabled:text-white/95 sm:w-auto"
          >
            {loading ? (
              <>
                <span
                  aria-hidden="true"
                  className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                />
                <span>Checking reply…</span>
              </>
            ) : (
              <>
                <ReplyIcon className="h-4 w-4" />
                <span>Reconcile reply</span>
              </>
            )}
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-[10px] border border-[var(--missing-border)] bg-[var(--missing-bg)] px-4 py-3 text-sm font-medium text-[var(--missing)]"
        >
          {error}
        </div>
      )}

      {promotedCount !== null && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-[10px] border border-[var(--confirmed-border)] bg-[var(--confirmed-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--confirmed)]"
        >
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>
            {promotedCount > 0
              ? `${promotedCount} item${promotedCount === 1 ? "" : "s"} confirmed from the client reply.`
              : "Reply checked. No new slot updates were verified from this message."}
          </span>
        </div>
      )}

      {conflicts.length > 0 && (
        <div
          role="region"
          aria-label="Conflicts requiring your decision"
          className="mt-5 space-y-3 rounded-[12px] border border-[var(--unclear-border)] bg-[var(--unclear-bg)]/55 p-4 sm:p-5"
        >
          <div>
            <h3 className="text-[11px] font-bold tracking-[0.08em] text-[var(--unclear)] uppercase">
              Conflicts to resolve ({conflicts.length})
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              The client reply disagrees with an existing value. Choose which one to keep.
            </p>
          </div>

          <ul className="space-y-3">
            {conflicts.map((conflict) => {
              const label = labelBySlot.get(conflict.slot) ?? conflict.slot;
              return (
                <li
                  key={conflict.slot}
                  className="rounded-[10px] border border-[var(--unclear-border)] bg-[var(--surface)] p-4 shadow-[0_1px_2px_rgb(var(--shadow-color)/0.04)]"
                >
                  <p className="text-[15px] font-bold text-[var(--heading)]">{label}</p>

                  <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-[8px] border border-[var(--border-soft)] bg-[var(--surface-secondary)] p-3">
                      <span className="block text-[11px] font-bold tracking-[0.06em] text-[var(--text-muted)] uppercase">
                        Current value
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-[var(--heading)]">
                        {conflict.existing}
                      </span>
                    </div>

                    <div className="rounded-[8px] border border-[var(--border)] bg-[var(--primary-soft)]/45 p-3">
                      <span className="block text-[11px] font-bold tracking-[0.06em] text-[var(--primary-text)] uppercase">
                        New client reply
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-[var(--heading)]">
                        {conflict.incoming}
                      </span>
                      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                        Quote: <q className="italic">{conflict.evidence.quote}</q>
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onKeepExisting(conflict.slot)}
                      className="rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--heading)] transition hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      Keep current
                    </button>
                    <button
                      type="button"
                      onClick={() => onAcceptReply(conflict)}
                      className="rounded-[8px] bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      Use client reply
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
