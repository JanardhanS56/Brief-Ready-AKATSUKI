"use client";

import { useId } from "react";
import { MAX_INPUT_CHARS, ProjectType } from "@/contracts";
import { PROJECT_TYPE_LABELS } from "@/lib/client/labels";
import { ArrowRightIcon, ChevronDownIcon, DiceIcon, LayersIcon } from "./Icons";

export const SAMPLE_REQUEST_TEXT =
  "Build a modern website quickly. It should be 3D and interactive.";

export interface RequestInputProps {
  text: string;
  projectType: ProjectType | "";
  loading: boolean;
  error: string | null;
  onTextChange: (next: string) => void;
  onProjectTypeChange: (next: ProjectType | "") => void;
  onSubmit: () => void;
  onLoadSample?: () => void;
}

export function RequestInput({
  text,
  projectType,
  loading,
  error,
  onTextChange,
  onProjectTypeChange,
  onSubmit,
  onLoadSample,
}: RequestInputProps) {
  const textareaId = useId();
  const selectId = useId();
  const charCount = text.length;
  const isEmpty = text.trim().length === 0;
  const isOverLimit = charCount > MAX_INPUT_CHARS;
  const isNearLimit = charCount >= Math.floor(MAX_INPUT_CHARS * 0.9);

  return (
    <section
      aria-labelledby={`${textareaId}-heading`}
      className="stationery-card p-5 sm:p-6 lg:px-7 lg:py-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id={`${textareaId}-heading`}
          className="text-[20px] leading-tight font-extrabold tracking-[-0.025em] text-[var(--heading)] sm:text-[22px]"
        >
          Client request
        </h2>

        <button
          type="button"
          onClick={() => (onLoadSample ? onLoadSample() : onTextChange(SAMPLE_REQUEST_TEXT))}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-[8px] px-2 py-1 text-sm font-semibold text-[var(--primary-text)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <DiceIcon className="h-[18px] w-[18px]" />
          <span>Try sample request</span>
        </button>
      </div>

      <form
        className="mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!loading && !isEmpty && !isOverLimit) {
            onSubmit();
          }
        }}
      >
        <div className="rounded-[10px] transition focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20">
          <label htmlFor={textareaId} className="sr-only">
            Client message
          </label>
          <textarea
            id={textareaId}
            rows={5}
            maxLength={MAX_INPUT_CHARS}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            aria-invalid={isOverLimit || undefined}
            placeholder="Paste your client’s message here..."
            className="block min-h-[118px] w-full resize-y rounded-[10px] border-0 bg-transparent px-1 pt-1 pb-2 text-[15px] leading-[1.6] text-[var(--text)] placeholder:text-[var(--text-placeholder)] focus:outline-none sm:min-h-[132px] sm:text-[16px]"
          />
          <div className="flex justify-end px-1 pt-0.5 pb-1">
            <span
              className={`text-xs font-medium tabular-nums ${
                isOverLimit
                  ? "text-[var(--missing)]"
                  : isNearLimit
                    ? "text-[var(--unclear)]"
                    : "text-[var(--text-muted)]"
              }`}
              aria-live="polite"
            >
              {charCount} / {MAX_INPUT_CHARS}
            </span>
          </div>
        </div>

        <div className="mt-3 border-t border-[var(--divider)] pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <LayersIcon className="h-[18px] w-[18px] shrink-0 text-[var(--heading)]" />
              <label
                htmlFor={selectId}
                className="text-sm font-semibold whitespace-nowrap text-[var(--heading)]"
              >
                Project type
              </label>
              <div className="relative min-w-[164px] flex-1 sm:flex-initial">
                <select
                  id={selectId}
                  value={projectType}
                  onChange={(e) => onProjectTypeChange(e.target.value as ProjectType | "")}
                  className="h-10 w-full appearance-none rounded-[8px] border border-[var(--border)] bg-[var(--surface)] pr-9 pl-3 text-sm font-medium text-[var(--text)] transition hover:border-[var(--border-strong)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20 focus:outline-none"
                >
                  <option value="">Auto-detect</option>
                  {ProjectType.options.map((pt) => (
                    <option key={pt} value={pt}>
                      {PROJECT_TYPE_LABELS[pt]}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || isEmpty || isOverLimit}
              aria-busy={loading}
              className="group inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-[9px] bg-[var(--primary)] px-6 text-[15px] font-bold text-[var(--text-inverse)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.14)] transition duration-150 hover:bg-[var(--primary-hover)] active:translate-y-[0.5px] active:bg-[var(--primary-active)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[#5c8d87] disabled:text-white/95 sm:w-auto sm:min-w-[216px]"
            >
              {loading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                  />
                  <span>Analyzing…</span>
                </>
              ) : (
                <>
                  <span>Analyze request</span>
                  <ArrowRightIcon className="h-[18px] w-[18px] transition-transform duration-150 group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--missing-border)] bg-[var(--missing-bg)] px-4 py-3 text-sm text-[var(--missing)]"
          >
            <span className="font-medium">{error}</span>
            {!loading && !isEmpty && !isOverLimit && (
              <button
                type="button"
                onClick={onSubmit}
                className="rounded-[7px] border border-[var(--missing-border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--missing)] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--missing)]"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
