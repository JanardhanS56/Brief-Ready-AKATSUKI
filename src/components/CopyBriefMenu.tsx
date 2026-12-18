"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon, CopyIcon } from "./Icons";

export interface CopyBriefMenuProps {
  copiedKind: "markdown" | "plain" | "failed" | null;
  onCopyMarkdown: () => void;
  onCopyPlain: () => void;
}

export function CopyBriefMenu({ copiedKind, onCopyMarkdown, onCopyPlain }: CopyBriefMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const label =
    copiedKind === "markdown"
      ? "Brief copied (MD)"
      : copiedKind === "plain"
        ? "Brief copied"
        : copiedKind === "failed"
          ? "Copy failed"
          : "Copy brief";

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-[44px] items-center gap-2 rounded-[9px] bg-[var(--primary)] px-4 text-sm font-bold text-[var(--text-inverse)] shadow-[0_1px_2px_rgb(var(--shadow-color)/0.14)] transition hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        <CopyIcon className="h-4 w-4" />
        <span>{label}</span>
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Copy brief format"
          className="absolute bottom-full left-0 z-20 mb-2 min-w-[196px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[0_10px_28px_rgb(var(--shadow-color)/0.14)]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onCopyMarkdown();
              setOpen(false);
            }}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)]"
          >
            Copy as Markdown
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onCopyPlain();
              setOpen(false);
            }}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)]"
          >
            Copy as plain text
          </button>
        </div>
      )}
    </div>
  );
}
