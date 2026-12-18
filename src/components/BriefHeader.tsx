"use client";

import type { AnalyzeResponse } from "@/contracts";
import { BriefReadyLogo } from "./BriefReadyLogo";
import { PencilIcon, PlusIcon, ShieldIcon } from "./Icons";

export interface BriefHeaderProps {
  inWorkspace: boolean;
  mode: AnalyzeResponse["mode"] | null;
  onOpenHowItWorks: () => void;
  onOpenPrivacy: () => void;
  onEditRequest?: () => void;
  onNewRequest?: () => void;
}

export function BriefHeader({
  inWorkspace,
  mode,
  onOpenHowItWorks,
  onOpenPrivacy,
  onEditRequest,
  onNewRequest,
}: BriefHeaderProps) {
  return (
    <header className="w-full border-b border-[var(--divider)] bg-[var(--background)]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-[clamp(32px,4vw,72px)]">
        <div className="flex min-w-0 items-center gap-3">
          <BriefReadyLogo />
          {inWorkspace && mode === "rules_only" && (
            <span className="hidden rounded-[6px] border border-[var(--unclear-border)] bg-[var(--unclear-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--unclear)] sm:inline-flex">
              Rules-only fallback
            </span>
          )}
          {inWorkspace && mode === "fixture" && (
            <span className="hidden rounded-[6px] border border-[var(--border)] bg-[var(--surface-secondary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--primary-text)] sm:inline-flex">
              Sample fixture
            </span>
          )}
        </div>

        <nav aria-label="Primary actions" className="flex shrink-0 items-center gap-1 sm:gap-4">
          {inWorkspace ? (
            <>
              <button
                type="button"
                onClick={onEditRequest}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-sm font-semibold text-[var(--heading)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <PencilIcon className="h-4 w-4 text-[var(--text-secondary)]" />
                <span className="hidden sm:inline">Edit request</span>
                <span className="sm:hidden">Edit</span>
              </button>
              <button
                type="button"
                onClick={onNewRequest}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--heading)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.06)] transition hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <PlusIcon className="h-4 w-4" />
                <span className="hidden sm:inline">New request</span>
                <span className="sm:hidden">New</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenHowItWorks}
                className="inline-flex min-h-[36px] items-center rounded-[8px] px-2 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-[var(--heading)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] sm:min-h-[38px] sm:px-2.5 sm:text-sm"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] px-2 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-[var(--heading)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] sm:min-h-[38px] sm:gap-1.5 sm:px-2.5 sm:text-sm"
              >
                <ShieldIcon className="h-3.5 w-3.5 text-[var(--text-secondary)] sm:h-4 sm:w-4" />
                <span>Privacy</span>
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
