"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { LedgerItem } from "@/contracts";
import { copyTextToClipboard } from "@/lib/client/clipboard";
import {
  briefDocToMarkdown,
  buildBriefDocument,
  ProvenanceMark,
} from "@/lib/client/tiptap-provenance";
import { composeBrief, formatBriefMarkdown, formatBriefPlain, TBC } from "@/shared/composer";
import { CopyBriefMenu } from "./CopyBriefMenu";
import { ChecklistIcon, PencilIcon, RefreshIcon } from "./Icons";

export interface BriefEditorPaneProps {
  items: LedgerItem[];
}

type CopyNotice = "markdown" | "plain" | "failed" | null;

function PaperclipSvg() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 42 74"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="pointer-events-none absolute -top-6 right-5 z-20 h-[62px] w-[36px] rotate-[16deg] drop-shadow-[0_3px_4px_rgba(13,55,49,0.22)] sm:-top-7 sm:right-6 sm:h-[70px] sm:w-[40px]"
    >
      <defs>
        <linearGradient
          id="clip-metal"
          x1="0"
          y1="0"
          x2="42"
          y2="74"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E4E9E8" />
          <stop offset="32%" stopColor="#9DA7A6" />
          <stop offset="58%" stopColor="#F5F8F7" />
          <stop offset="85%" stopColor="#7C8785" />
          <stop offset="100%" stopColor="#CFD7D5" />
        </linearGradient>
      </defs>
      <path
        d="M14 55V16C14 8.8 19.8 3 27 3C34.2 3 40 8.8 40 16V53C40 62.9 32 71 22 71C12.1 71 4 62.9 4 53V22"
        stroke="url(#clip-metal)"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 55V16C14 8.8 19.8 3 27 3C34.2 3 40 8.8 40 16V53C40 62.9 32 71 22 71C12.1 71 4 62.9 4 53V22"
        stroke="#485452"
        strokeOpacity="0.28"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path
        d="M14 55C14 60 17.6 64 22 64C26.4 64 30 60 30 55V20C30 17.2 27.8 15 25 15C22.2 15 20 17.2 20 20V49"
        stroke="url(#clip-metal)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BriefEditorPane({ items }: BriefEditorPaneProps) {
  const brief = useMemo(() => composeBrief(items), [items]);
  const generatedDoc = useMemo(() => buildBriefDocument(items), [items]);
  const [editorModified, setEditorModified] = useState(false);
  const [confirmSync, setConfirmSync] = useState(false);
  const [copyNotice, setCopyNotice] = useState<CopyNotice>(null);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const syncingRef = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, ProvenanceMark],
    content: generatedDoc,
    editorProps: {
      attributes: {
        "aria-label": "Editable project brief",
        class: "tiptap-brief min-h-[260px]",
      },
    },
    onUpdate: () => {
      if (!syncingRef.current) {
        setEditorModified(true);
      }
    },
  });

  useEffect(() => {
    if (!editor || editorModified) return;
    syncingRef.current = true;
    editor.commands.setContent(generatedDoc);
    syncingRef.current = false;
  }, [editor, generatedDoc, editorModified]);

  function performSyncFromLedger() {
    if (!editor) return;
    syncingRef.current = true;
    editor.commands.setContent(generatedDoc);
    syncingRef.current = false;
    setEditorModified(false);
    setConfirmSync(false);
  }

  function handleSyncClick() {
    if (editorModified) {
      setConfirmSync(true);
      return;
    }
    performSyncFromLedger();
  }

  async function handleCopy(kind: "markdown" | "plain") {
    const textToCopy =
      kind === "markdown"
        ? editorModified && editor
          ? briefDocToMarkdown(editor.getJSON())
          : formatBriefMarkdown(brief)
        : editorModified && editor
          ? editor.getText({ blockSeparator: "\n" })
          : formatBriefPlain(brief);

    const ok = await copyTextToClipboard(textToCopy);
    setCopyNotice(ok ? kind : "failed");
    window.setTimeout(() => {
      setCopyNotice((curr) => (curr === kind || curr === "failed" ? null : curr));
    }, 2400);
  }

  return (
    <section aria-labelledby="brief-pane-heading" className="min-w-0 pt-3 pr-1.5 pb-4 pl-1">
      <div className="paper-stack">
        <PaperclipSvg />

        <div className="paper-sheet px-5 py-6 sm:px-7 sm:py-7">
          {/* Paper Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--divider)] pr-8 pb-3.5 sm:pr-10">
            <div className="flex items-center gap-2">
              <h2
                id="brief-pane-heading"
                className="font-editorial text-[30px] leading-none font-normal tracking-[-0.02em] text-[var(--heading)] sm:text-[34px]"
              >
                Draft brief
              </h2>
              <PencilIcon className="mt-1 h-[17px] w-[17px] text-[var(--heading)]" />
            </div>

            <button
              type="button"
              onClick={handleSyncClick}
              className={`inline-flex items-center gap-1.5 rounded-[7px] px-2 py-1 text-[13px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                editorModified
                  ? "bg-[var(--primary-soft)] text-[var(--primary-deep)] hover:brightness-95"
                  : "text-[var(--primary-text)] hover:bg-[var(--surface-hover)] hover:text-[var(--primary-deep)]"
              }`}
            >
              <RefreshIcon className="h-[15px] w-[15px]" />
              <span>Sync from ledger</span>
            </button>
          </div>

          {confirmSync && (
            <div
              role="alertdialog"
              aria-label="Confirm sync from ledger"
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--unclear-border)] bg-[var(--unclear-bg)] px-3 py-2 text-xs text-[var(--unclear)]"
            >
              <span className="font-semibold">
                Replace your manual edits with the latest ledger?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={performSyncFromLedger}
                  className="rounded-[6px] bg-[var(--primary)] px-2.5 py-1 text-xs font-bold text-white hover:bg-[var(--primary-hover)]"
                >
                  Replace edits
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmSync(false)}
                  className="rounded-[6px] border border-[var(--border)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--heading)] hover:bg-[var(--surface-hover)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Real editable TipTap editor */}
          <div className="mt-1">
            <EditorContent editor={editor} />
          </div>

          {/* Paper footer actions */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <CopyBriefMenu
                copiedKind={copyNotice}
                onCopyMarkdown={() => void handleCopy("markdown")}
                onCopyPlain={() => void handleCopy("plain")}
              />

              <button
                type="button"
                aria-expanded={checklistOpen}
                aria-controls="draft-checklist-panel"
                onClick={() => setChecklistOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-[6px] px-1 py-1 text-sm font-bold text-[var(--heading)] underline decoration-[var(--heading)]/40 underline-offset-4 transition hover:text-[var(--primary-text)] hover:decoration-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <ChecklistIcon className="h-4 w-4 text-[var(--text-secondary)]" />
                <span>Checklist</span>
                <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                  ({brief.checklist.length})
                </span>
              </button>
            </div>

            {editorModified && (
              <span className="text-xs font-semibold text-[var(--builder)]">Edited manually</span>
            )}
          </div>

          {checklistOpen && (
            <div
              id="draft-checklist-panel"
              className="mt-4 rounded-[10px] border border-[var(--border-soft)] bg-[var(--surface-secondary)] p-3.5"
            >
              <h3 className="text-[11px] font-bold tracking-[0.08em] text-[var(--text-muted)] uppercase">
                Delivery checklist ({brief.checklist.length})
              </h3>
              {brief.checklist.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-[13px] text-[var(--text)]">
                  {brief.checklist.map((line, idx) => (
                    <li key={`${idx}-${line}`} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-block h-3.5 w-3.5 shrink-0 rounded-[3px] border border-[var(--border-strong)] bg-white"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                  No settled checklist items yet. Confirm items or set builder decisions to build
                  the checklist.
                </p>
              )}
            </div>
          )}

          {/* Subtle provenance key */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--border-soft)] pt-3 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-[3px] border border-[var(--confirmed-border)] bg-[var(--confirmed-bg)]"
              />
              <span>Verified quote</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-[3px] border border-[var(--builder-border)] bg-[var(--builder-bg)]"
              />
              <span>Builder decision</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="italic">{TBC}</span>
              <span>Unsettled</span>
            </span>
          </div>

          <div aria-live="polite" className="sr-only">
            {copyNotice === "markdown" ? "Brief copied as Markdown." : ""}
            {copyNotice === "plain" ? "Brief copied as plain text." : ""}
            {copyNotice === "failed" ? "Unable to copy brief automatically." : ""}
          </div>
        </div>
      </div>
    </section>
  );
}
