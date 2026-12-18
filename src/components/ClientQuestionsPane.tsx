"use client";

import { useState } from "react";
import type { Question } from "@/contracts";
import {
  copyTextToClipboard,
  formatQuestionsMessage,
  type QuestionTone,
} from "@/lib/client/clipboard";
import { CheckIcon, CopyIcon, MessageIcon } from "./Icons";

export interface ClientQuestionsPaneProps {
  questions: Question[];
  dismissedCount?: number;
  onDismissQuestion?: (questionId: string) => void;
  onRestoreQuestions?: () => void;
}

export function ClientQuestionsPane({
  questions,
  dismissedCount = 0,
  onDismissQuestion,
  onRestoreQuestions,
}: ClientQuestionsPaneProps) {
  const [tone, setTone] = useState<QuestionTone>("friendly");
  const [copyStatus, setCopyStatus] = useState<"ok" | "failed" | null>(null);

  async function handleCopyQuestions() {
    const message = formatQuestionsMessage(questions, tone);
    const ok = await copyTextToClipboard(message);
    setCopyStatus(ok ? "ok" : "failed");
    window.setTimeout(() => {
      setCopyStatus(null);
    }, 2200);
  }

  return (
    <section aria-labelledby="client-questions-heading" className="stationery-card p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="client-questions-heading"
              className="text-[22px] leading-tight font-extrabold tracking-[-0.025em] text-[var(--heading)] sm:text-[24px]"
            >
              Client questions
            </h2>
            <span className="inline-flex min-w-[26px] items-center justify-center rounded-[6px] bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-bold text-[var(--primary-deep)] tabular-nums">
              {questions.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Clear up the remaining details before you start.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {dismissedCount > 0 && onRestoreQuestions && (
            <button
              type="button"
              onClick={onRestoreQuestions}
              className="text-xs font-semibold text-[var(--primary-text)] underline underline-offset-2 transition hover:text-[var(--primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              Restore {dismissedCount} dismissed
            </button>
          )}

          <div
            role="group"
            aria-label="Question message tone"
            className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--surface-muted)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={tone === "friendly"}
              onClick={() => setTone("friendly")}
              className={`rounded-[6px] px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] ${
                tone === "friendly"
                  ? "bg-[var(--primary)] text-[var(--text-inverse)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.14)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--heading)]"
              }`}
            >
              Friendly
            </button>
            <button
              type="button"
              aria-pressed={tone === "formal"}
              onClick={() => setTone("formal")}
              className={`rounded-[6px] px-3 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] ${
                tone === "formal"
                  ? "bg-[var(--primary)] text-[var(--text-inverse)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.14)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--heading)]"
              }`}
            >
              Formal
            </button>
          </div>
        </div>
      </div>

      {questions.length > 0 ? (
        <>
          <ol className="mt-5 divide-y divide-[var(--border-soft)] overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
            {questions.map((q, index) => (
              <li
                key={q.id}
                className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[var(--surface-secondary)] sm:flex-row sm:items-start sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[var(--surface-muted)] text-xs font-bold text-[var(--heading)] tabular-nums"
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 space-y-1.5">
                    <p className="text-[15px] leading-snug font-semibold text-[var(--heading)]">
                      {q.text[tone]}
                    </p>
                    {q.options.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-xs font-medium text-[var(--text-muted)]">
                          Suggested:
                        </span>
                        {q.options.map((opt) => (
                          <span
                            key={opt}
                            className="inline-flex items-center rounded-[5px] border border-[var(--border-soft)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
                  <span
                    className={`inline-flex items-center rounded-[5px] border px-2 py-0.5 text-[11px] font-bold ${
                      q.mustAsk
                        ? "border-[var(--missing-border)] bg-[var(--missing-bg)] text-[var(--missing)]"
                        : "border-[var(--border-soft)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
                    }`}
                  >
                    {q.mustAsk ? "Must ask" : "Optional"}
                  </span>
                  {onDismissQuestion && (
                    <button
                      type="button"
                      onClick={() => onDismissQuestion(q.id)}
                      aria-label={`Dismiss question ${index + 1}`}
                      className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--heading)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              Nothing is sent automatically. Review and paste into your client chat or email.
            </p>
            <button
              type="button"
              onClick={() => void handleCopyQuestions()}
              className="inline-flex h-[44px] items-center gap-2 rounded-[9px] bg-[var(--primary)] px-5 text-sm font-bold text-[var(--text-inverse)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.14)] transition hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              {copyStatus === "ok" ? (
                <>
                  <CheckIcon className="h-4 w-4" />
                  <span>Questions copied</span>
                </>
              ) : (
                <>
                  <CopyIcon className="h-4 w-4" />
                  <span>{`Copy ${tone} questions`}</span>
                </>
              )}
            </button>
          </div>
        </>
      ) : (
        <div className="mt-5 flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--border)] bg-[var(--surface-secondary)] px-6 py-10 text-center">
          <MessageIcon className="h-6 w-6 text-[var(--text-muted)]" />
          <p className="mt-2 text-sm font-bold text-[var(--heading)]">
            No open client questions remaining
          </p>
          <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
            Every generated question is dismissed or resolved. You can restore dismissed items above
            or review unresolved slots in the Decision ledger.
          </p>
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {copyStatus === "ok" ? "Client questions copied to clipboard." : ""}
        {copyStatus === "failed" ? "Unable to copy questions automatically." : ""}
      </div>
    </section>
  );
}
