"use client";

import { useId } from "react";
import { MAX_INPUT_CHARS, ProjectType } from "@/contracts";
import { PROJECT_TYPE_LABELS } from "@/lib/client/labels";

export const SAMPLE_REQUEST_TEXT = "Build a modern website quickly";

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
  const hintId = useId();
  const charCount = text.length;
  const isEmpty = text.trim().length === 0;
  const isOverLimit = charCount > MAX_INPUT_CHARS;

  return (
    <section
      aria-labelledby={`${textareaId}-heading`}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`${textareaId}-heading`} className="text-base font-semibold text-slate-900">
            Paste client request
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Paste a raw message or email body. BriefReady surfaces what is proven, vague, or missing
            without inventing details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (onLoadSample ? onLoadSample() : onTextChange(SAMPLE_REQUEST_TEXT))}
          disabled={loading}
          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Try sample request
        </button>
      </div>

      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!loading && !isEmpty && !isOverLimit) {
            onSubmit();
          }
        }}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={textareaId} className="text-sm font-medium text-slate-800">
              Client message
            </label>
            <span
              className={`text-xs font-medium tabular-nums ${
                isOverLimit ? "text-rose-700" : "text-slate-600"
              }`}
              aria-live="polite"
            >
              {charCount} / {MAX_INPUT_CHARS}
            </span>
          </div>
          <textarea
            id={textareaId}
            rows={5}
            maxLength={MAX_INPUT_CHARS}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            aria-describedby={hintId}
            aria-invalid={isOverLimit || undefined}
            placeholder="e.g. Build a modern website quickly"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/15 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-[200px]">
            <label htmlFor={selectId} className="block text-sm font-medium text-slate-800">
              Project type <span className="font-normal text-slate-600">(optional)</span>
            </label>
            <select
              id={selectId}
              value={projectType}
              onChange={(e) => onProjectTypeChange(e.target.value as ProjectType | "")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/15 focus:outline-none"
            >
              <option value="">Auto-detect from request</option>
              {ProjectType.options.map((pt) => (
                <option key={pt} value={pt}>
                  {PROJECT_TYPE_LABELS[pt]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading || isEmpty || isOverLimit}
            aria-busy={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-100"
          >
            {loading ? "Analyzing request…" : "Analyze request"}
          </button>
        </div>

        <div
          id={hintId}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700"
        >
          <span className="font-semibold text-slate-900">Privacy notice:</span> Before anything
          leaves your browser, emails, URLs, phone numbers, and greeting/sign-off names (heuristic
          match) are masked into tokens like <code className="font-mono">[EMAIL_1]</code> and
          restored locally on return. Only the masked request text and optional project type are
          sent to <code className="font-mono">/api/analyze</code>. The server is stateless and never
          stores or logs request text.
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-900"
          >
            <span>{error}</span>
            {!loading && !isEmpty && !isOverLimit && (
              <button
                type="button"
                onClick={onSubmit}
                className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-900 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rose-900"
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
