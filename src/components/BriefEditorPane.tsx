"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { LedgerItem, Question } from "@/contracts";
import {
  copyTextToClipboard,
  formatQuestionsMessage,
  type QuestionTone,
} from "@/lib/client/clipboard";
import {
  briefDocToMarkdown,
  buildBriefDocument,
  ProvenanceMark,
} from "@/lib/client/tiptap-provenance";
import { composeBrief, formatBriefMarkdown, formatBriefPlain, TBC } from "@/shared/composer";

export interface BriefEditorPaneProps {
  items: LedgerItem[];
  questions: Question[];
  dismissedCount?: number;
  onDismissQuestion?: (questionId: string) => void;
  onRestoreQuestions?: () => void;
}

type CopyNotice = "markdown" | "plain" | "questions" | "failed" | null;

export function BriefEditorPane({
  items,
  questions,
  dismissedCount = 0,
  onDismissQuestion,
  onRestoreQuestions,
}: BriefEditorPaneProps) {
  const brief = useMemo(() => composeBrief(items), [items]);
  const generatedDoc = useMemo(() => buildBriefDocument(items), [items]);
  const [editorModified, setEditorModified] = useState(false);
  const [tone, setTone] = useState<QuestionTone>("friendly");
  const [copyNotice, setCopyNotice] = useState<CopyNotice>(null);
  const syncingRef = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, ProvenanceMark],
    content: generatedDoc,
    editorProps: {
      attributes: {
        "aria-label": "Editable project brief",
        class:
          "tiptap-brief min-h-[240px] rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none",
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

  function handleResetFromLedger() {
    if (!editor) return;
    syncingRef.current = true;
    editor.commands.setContent(generatedDoc);
    syncingRef.current = false;
    setEditorModified(false);
  }

  async function handleCopy(kind: Exclude<CopyNotice, null | "failed">) {
    let textToCopy = "";
    if (kind === "markdown") {
      textToCopy =
        editorModified && editor
          ? briefDocToMarkdown(editor.getJSON())
          : formatBriefMarkdown(brief);
    } else if (kind === "plain") {
      textToCopy =
        editorModified && editor
          ? editor.getText({ blockSeparator: "\n" })
          : formatBriefPlain(brief);
    } else {
      textToCopy = formatQuestionsMessage(questions, tone);
    }

    const ok = await copyTextToClipboard(textToCopy);
    setCopyNotice(ok ? kind : "failed");
    window.setTimeout(() => {
      setCopyNotice((curr) => (curr === kind || curr === "failed" ? null : curr));
    }, 2200);
  }

  return (
    <section
      aria-labelledby="brief-pane-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div>
          <h2
            id="brief-pane-heading"
            className="text-xs font-semibold tracking-wider text-slate-700 uppercase"
          >
            Draft Brief (Editable)
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Fed by template composer; unresolved items read &ldquo;{TBC}&rdquo;.
          </p>
        </div>

        {editorModified && (
          <button
            type="button"
            onClick={handleResetFromLedger}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Sync from ledger
          </button>
        )}
      </div>

      <div className="flex-1 space-y-5 p-4">
        <div>
          <EditorContent editor={editor} />
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-xs border-b border-emerald-500 bg-emerald-50"
              />
              <span>Verified quote</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-xs border-b border-indigo-500 bg-indigo-50"
              />
              <span>Builder decision</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="italic text-slate-600">{TBC}</span>
              <span>Unsettled</span>
            </span>
            <span className="ml-auto text-slate-600 tabular-nums">
              {brief.checklist.length} checklist item{brief.checklist.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy("markdown")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {copyNotice === "markdown" ? "Copied Markdown ✓" : "Copy brief (Markdown)"}
            </button>
            <button
              type="button"
              onClick={() => void handleCopy("plain")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {copyNotice === "plain" ? "Copied plain text ✓" : "Copy brief (Plain)"}
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
              Client Questions ({questions.length})
            </h3>
            <div className="flex items-center gap-2">
              {dismissedCount > 0 && onRestoreQuestions && (
                <button
                  type="button"
                  onClick={onRestoreQuestions}
                  className="text-xs font-medium text-slate-600 underline hover:text-slate-900"
                >
                  Restore {dismissedCount} dismissed
                </button>
              )}
              <div
                role="group"
                aria-label="Question message tone"
                className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  aria-pressed={tone === "friendly"}
                  onClick={() => setTone("friendly")}
                  className={`rounded px-2 py-0.5 font-medium ${
                    tone === "friendly"
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:text-slate-900"
                  }`}
                >
                  Friendly
                </button>
                <button
                  type="button"
                  aria-pressed={tone === "formal"}
                  onClick={() => setTone("formal")}
                  className={`rounded px-2 py-0.5 font-medium ${
                    tone === "formal"
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:text-slate-900"
                  }`}
                >
                  Formal
                </button>
              </div>
            </div>
          </div>

          {questions.length > 0 ? (
            <>
              <ol className="mt-2 space-y-2 text-xs text-slate-700">
                {questions.map((q, index) => (
                  <li key={q.id} className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {index + 1}. {q.text[tone]}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            q.mustAsk ? "bg-rose-100 text-rose-900" : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {q.mustAsk ? "Must ask" : "Nice to ask"}
                        </span>
                        {onDismissQuestion && (
                          <button
                            type="button"
                            onClick={() => onDismissQuestion(q.id)}
                            aria-label={`Dismiss question ${index + 1}`}
                            className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
                          >
                            Dismiss
                          </button>
                        )}
                      </div>
                    </div>
                    {q.options.length > 0 && (
                      <p className="mt-1 text-slate-600">Options: {q.options.join(" · ")}</p>
                    )}
                  </li>
                ))}
              </ol>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy("questions")}
                  className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  {copyNotice === "questions" ? "Copied message ✓" : `Copy ${tone} questions`}
                </button>
              </div>
            </>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">No open client questions remaining.</p>
          )}

          <div aria-live="polite" className="sr-only">
            {copyNotice && copyNotice !== "failed" ? "Copied to clipboard." : ""}
            {copyNotice === "failed" ? "Unable to copy automatically." : ""}
          </div>
        </div>
      </div>
    </section>
  );
}
