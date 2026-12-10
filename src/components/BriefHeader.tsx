import type { AnalyzeResponse, ProjectType } from "@/contracts";
import type { LedgerCounts } from "@/lib/client/counts";
import { PROJECT_TYPE_LABELS, STATUS_META } from "@/lib/client/labels";

export interface BriefHeaderProps {
  projectType: ProjectType | null;
  mode: AnalyzeResponse["mode"] | null;
  counts: LedgerCounts | null;
}

export function BriefHeader({ projectType, mode, counts }: BriefHeaderProps) {
  return (
    <header className="border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold tracking-tight">BriefReady</span>
          {projectType && (
            <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700">
              {PROJECT_TYPE_LABELS[projectType]}
            </span>
          )}
          {mode === "rules_only" && (
            <span className="rounded-md bg-amber-950 px-2.5 py-0.5 text-xs font-medium text-amber-200 ring-1 ring-amber-700">
              Rules-only fallback
            </span>
          )}
          {mode === "fixture" && (
            <span className="rounded-md bg-sky-950 px-2.5 py-0.5 text-xs font-medium text-sky-200 ring-1 ring-sky-700">
              Sample fixture
            </span>
          )}
        </div>

        {counts ? (
          <div
            aria-label="Decision summary counts"
            className="flex flex-wrap items-center gap-2 text-xs font-medium"
          >
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950/90 px-2.5 py-1 text-emerald-200 ring-1 ring-emerald-700">
              <span aria-hidden="true">{STATUS_META.confirmed.symbol}</span>
              <span>{counts.confirmed} Confirmed</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-950/90 px-2.5 py-1 text-amber-200 ring-1 ring-amber-700">
              <span aria-hidden="true">{STATUS_META.unclear.symbol}</span>
              <span>{counts.unclear} Unclear</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-950/90 px-2.5 py-1 text-rose-200 ring-1 ring-rose-700">
              <span aria-hidden="true">{STATUS_META.missing.symbol}</span>
              <span>{counts.missing} Missing</span>
            </span>
            {counts.userSet > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-950/90 px-2.5 py-1 text-indigo-200 ring-1 ring-indigo-700">
                <span aria-hidden="true">{STATUS_META.user_set.symbol}</span>
                <span>{counts.userSet} Builder decision</span>
              </span>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-300">Evidence-grounded project briefs</p>
        )}
      </div>
    </header>
  );
}
