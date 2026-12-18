"use client";

import type { KeyboardEvent } from "react";
import { DocumentIcon, MessageIcon, ReplyIcon } from "./Icons";

export type WorkspaceTab = "review" | "questions" | "reply";

export interface WorkspaceTabsProps {
  activeTab: WorkspaceTab;
  questionCount: number;
  conflictCount: number;
  onTabChange: (tab: WorkspaceTab) => void;
}

const TAB_ORDER: WorkspaceTab[] = ["review", "questions", "reply"];

export function WorkspaceTabs({
  activeTab,
  questionCount,
  conflictCount,
  onTabChange,
}: WorkspaceTabsProps) {
  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, current: WorkspaceTab) {
    const idx = TAB_ORDER.indexOf(current);
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TAB_ORDER.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TAB_ORDER.length - 1;

    if (nextIdx >= 0) {
      e.preventDefault();
      const nextTab = TAB_ORDER[nextIdx];
      onTabChange(nextTab);
      const nextBtn = e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(
        `[data-tab="${nextTab}"]`,
      );
      nextBtn?.focus();
    }
  }

  const baseTab =
    "relative inline-flex items-center gap-1.5 whitespace-nowrap px-0.5 py-2.5 text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] rounded-t-[4px] sm:gap-2 sm:px-1 sm:py-3 sm:text-[14px]";
  const activeStyle = "font-bold text-[var(--primary-text)]";
  const inactiveStyle = "font-semibold text-[var(--text-secondary)] hover:text-[var(--heading)]";

  return (
    <div className="border-b border-[var(--divider)]">
      <div
        role="tablist"
        aria-label="Workspace sections"
        className="flex items-center gap-4 overflow-x-auto sm:gap-7"
      >
        <button
          id="tab-review"
          data-tab="review"
          type="button"
          role="tab"
          aria-selected={activeTab === "review"}
          aria-controls="panel-review"
          tabIndex={activeTab === "review" ? 0 : -1}
          onClick={() => onTabChange("review")}
          onKeyDown={(e) => handleKeyDown(e, "review")}
          className={`${baseTab} ${activeTab === "review" ? activeStyle : inactiveStyle}`}
        >
          <DocumentIcon className="hidden h-[17px] w-[17px] shrink-0 min-[420px]:block" />
          <span>Review</span>
          {activeTab === "review" && (
            <span
              aria-hidden="true"
              className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[var(--primary)]"
            />
          )}
        </button>

        <button
          id="tab-questions"
          data-tab="questions"
          type="button"
          role="tab"
          aria-selected={activeTab === "questions"}
          aria-controls="panel-questions"
          tabIndex={activeTab === "questions" ? 0 : -1}
          onClick={() => onTabChange("questions")}
          onKeyDown={(e) => handleKeyDown(e, "questions")}
          className={`${baseTab} ${activeTab === "questions" ? activeStyle : inactiveStyle}`}
        >
          <MessageIcon className="hidden h-[17px] w-[17px] shrink-0 min-[420px]:block" />
          <span>Client questions</span>
          <span
            className={`inline-flex min-w-[20px] items-center justify-center rounded-[5px] px-1.5 py-0.5 text-[11px] font-bold tabular-nums sm:min-w-[22px] ${
              activeTab === "questions"
                ? "bg-[var(--primary-soft)] text-[var(--primary-deep)]"
                : "bg-[var(--divider)]/70 text-[var(--text-secondary)]"
            }`}
          >
            {questionCount}
          </span>
          {activeTab === "questions" && (
            <span
              aria-hidden="true"
              className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[var(--primary)]"
            />
          )}
        </button>

        <button
          id="tab-reply"
          data-tab="reply"
          type="button"
          role="tab"
          aria-selected={activeTab === "reply"}
          aria-controls="panel-reply"
          tabIndex={activeTab === "reply" ? 0 : -1}
          onClick={() => onTabChange("reply")}
          onKeyDown={(e) => handleKeyDown(e, "reply")}
          className={`${baseTab} ${activeTab === "reply" ? activeStyle : inactiveStyle}`}
        >
          <ReplyIcon className="hidden h-[17px] w-[17px] shrink-0 min-[420px]:block" />
          <span>Client reply</span>
          {conflictCount > 0 && (
            <span className="inline-flex items-center rounded-[5px] border border-[var(--unclear-border)] bg-[var(--unclear-bg)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--unclear)] tabular-nums">
              {conflictCount} conflict{conflictCount === 1 ? "" : "s"}
            </span>
          )}
          {activeTab === "reply" && (
            <span
              aria-hidden="true"
              className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[var(--primary)]"
            />
          )}
        </button>
      </div>
    </div>
  );
}
