"use client";

import { useId } from "react";
import { type Conflict, type LedgerItem, MAX_INPUT_CHARS } from "@/contracts";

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

  return (
    <section
      aria-labelledby={`${textareaId}-heading`}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id={`${textareaId}-heading`} className="text-base font-semibold text-slate-900">
            Reconcile client reply
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Paste the client&apos;s follow-up message. Answered items promote to Confirmed with a
            quote from the reply; conflicts wait for your choice.
          </p>
        </div>
        <span
          className={`text-xs font-medium tabular-nums ${
            isOverLimit ? "text-rose-700" : "text-slate-600"
          }`}
        >
          {replyText.length} / {MAX_INPUT_CHARS}
        </span>
      </div>

      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!loading && !isEmpty && !isOverLimit) {
            onReconcile();
          }
        }}
      >
        <label htmlFor={textareaId} className="sr-only">
          Client reply message
        </label>
        <textarea
          id={textareaId}
          rows={3}
          maxLength={MAX_INPUT_CHARS}
          value={replyText}
          onChange={(e) => onReplyTextChange(e.target.value)}
          placeholder="Paste the client's answer here (e.g. We need 5 pages by March 15, budget is $3,000)..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/15 focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Client reply is PII-masked in your browser before sending to{" "}
            <code className="font-mono">/api/reconcile</code>.
          </p>
          <button
            type="submit"
            disabled={loading || isEmpty || isOverLimit}
            aria-busy={loading}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-100"
          >
            {loading ? "Reconciling reply…" : "Reconcile reply"}
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
        >
          {error}
        </div>
      )}

      {promotedCount !== null && (
        <div
          role="status"
          className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900"
        >
          {promotedCount > 0
            ? `Promoted ${promotedCount} item${promotedCount === 1 ? "" : "s"} from client reply.`
            : "Reply checked. No new slot updates were verified from this message."}
        </div>
      )}

      {conflicts.length > 0 && (
        <div
          role="region"
          aria-label="Conflicts requiring your decision"
          className="mt-4 space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4"
        >
          <h3 className="text-xs font-semibold tracking-wider text-amber-950 uppercase">
            Conflicts to resolve ({conflicts.length})
          </h3>
          <ul className="space-y-2.5">
            {conflicts.map((conflict) => {
              const label = labelBySlot.get(conflict.slot) ?? conflict.slot;
              return (
                <li
                  key={conflict.slot}
                  className="rounded-md border border-amber-200 bg-white p-3 text-xs text-slate-800"
                >
                  <p className="font-semibold text-slate-900">{label}</p>
                  <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded bg-slate-50 p-2">
                      <span className="font-medium text-slate-600">Current value:</span>{" "}
                      <span className="font-semibold text-slate-900">{conflict.existing}</span>
                    </div>
                    <div className="rounded bg-sky-50 p-2">
                      <span className="font-medium text-sky-900">Client reply says:</span>{" "}
                      <span className="font-semibold text-sky-950">{conflict.incoming}</span>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Quote: <q className="italic">{conflict.evidence.quote}</q>
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onKeepExisting(conflict.slot)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Keep current
                    </button>
                    <button
                      type="button"
                      onClick={() => onAcceptReply(conflict)}
                      className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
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
