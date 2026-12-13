"use client";

import { useEffect, useState } from "react";
import type { AnalyzeResponse, Conflict, PiiMap, ProjectType } from "@/contracts";
import { analyzeRequest, ClientApiError, reconcileRequest } from "@/lib/client/api";
import { computeLedgerCounts } from "@/lib/client/counts";
import {
  clearDraft,
  loadDraft,
  readDraftOptIn,
  restoreDraftPiiMap,
  saveDraft,
  writeDraftOptIn,
} from "@/lib/client/draft-storage";
import {
  acceptConflictReply,
  applyBuilderEdit,
  dismissQuestionId,
  keepConflictExisting,
  type LedgerHistory,
  revertBuilderEdit,
} from "@/lib/client/ledger-state";
import { BriefEditorPane } from "./BriefEditorPane";
import { BriefHeader } from "./BriefHeader";
import { HighlightedRequest } from "./HighlightedRequest";
import { LedgerPane } from "./LedgerPane";
import { ReplyReconcilePane } from "./ReplyReconcilePane";
import { RequestInput, SAMPLE_REQUEST_TEXT } from "./RequestInput";

export interface BriefWorkspaceProps {
  initialRequestText?: string;
  initialAnalysis?: AnalyzeResponse | null;
}

export function BriefWorkspace({
  initialRequestText = "",
  initialAnalysis = null,
}: BriefWorkspaceProps) {
  const [text, setText] = useState(initialRequestText);
  const [projectType, setProjectType] = useState<ProjectType | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(initialAnalysis);
  const [analyzedText, setAnalyzedText] = useState(initialAnalysis ? initialRequestText : "");
  const [requestPiiMap, setRequestPiiMap] = useState<PiiMap>([]);
  const [ledgerHistory, setLedgerHistory] = useState<LedgerHistory>({});
  const [dismissedQuestionIds, setDismissedQuestionIds] = useState<string[]>([]);
  const [replyText, setReplyText] = useState("");
  const [reconciling, setReconciling] = useState(false);
  const [reconcileError, setReconcileError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [promotedCount, setPromotedCount] = useState<number | null>(null);
  const [activeSlot, setActiveSlot] = useState<string | null>(null);
  const [draftOptIn, setDraftOptIn] = useState(false);
  const [storageHydrated, setStorageHydrated] = useState(false);

  useEffect(() => {
    const enabled = readDraftOptIn();
    setDraftOptIn(enabled);
    if (enabled && !initialAnalysis && !initialRequestText) {
      const saved = loadDraft();
      if (saved) {
        setText(saved.text);
        setProjectType(saved.projectType);
        setAnalyzedText(saved.analyzedText);
        setAnalysis(saved.analysis);
        setRequestPiiMap(restoreDraftPiiMap(saved.analyzedText));
        setLedgerHistory(saved.ledgerHistory);
        setDismissedQuestionIds(saved.dismissedQuestionIds);
      }
    }
    setStorageHydrated(true);
  }, [initialAnalysis, initialRequestText]);

  useEffect(() => {
    if (!storageHydrated || !draftOptIn) return;
    saveDraft({
      text,
      projectType,
      analyzedText,
      analysis,
      ledgerHistory,
      dismissedQuestionIds,
    });
  }, [
    storageHydrated,
    draftOptIn,
    text,
    projectType,
    analyzedText,
    analysis,
    ledgerHistory,
    dismissedQuestionIds,
  ]);

  function handleToggleDraftOptIn(enabled: boolean) {
    setDraftOptIn(enabled);
    writeDraftOptIn(enabled);
    if (enabled) {
      saveDraft({
        text,
        projectType,
        analyzedText,
        analysis,
        ledgerHistory,
        dismissedQuestionIds,
      });
    }
  }

  function handleClearDraft() {
    clearDraft();
    setText("");
    setProjectType("");
    setAnalyzedText("");
    setAnalysis(null);
    setRequestPiiMap([]);
    setLedgerHistory({});
    setDismissedQuestionIds([]);
    setError(null);
  }

  async function handleAnalyze(overrideText?: string) {
    const input = overrideText ?? text;
    setLoading(true);
    setError(null);
    setActiveSlot(null);

    try {
      const { response, piiMap } = await analyzeRequest(input, projectType || undefined);
      setAnalysis(response);
      setAnalyzedText(input);
      setRequestPiiMap(piiMap);
      setLedgerHistory({});
      setDismissedQuestionIds([]);
      setConflicts([]);
      setPromotedCount(null);
      setReconcileError(null);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong while analyzing the request.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleEditItem(slot: string, nextValue: string) {
    if (!analysis) return;
    const next = applyBuilderEdit(analysis.items, ledgerHistory, slot, nextValue);
    setAnalysis({ ...analysis, items: next.items });
    setLedgerHistory(next.history);
  }

  function handleRevertItem(slot: string) {
    if (!analysis) return;
    const next = revertBuilderEdit(analysis.items, ledgerHistory, slot);
    setAnalysis({ ...analysis, items: next.items });
    setLedgerHistory(next.history);
  }

  function handleDismissQuestion(questionId: string) {
    setDismissedQuestionIds((prev) => dismissQuestionId(prev, questionId));
  }

  async function handleReconcile() {
    if (!analysis) return;
    setReconciling(true);
    setReconcileError(null);

    try {
      const prevItems = analysis.items;
      const effectiveRequestPiiMap =
        requestPiiMap.length > 0 || !analyzedText
          ? requestPiiMap
          : restoreDraftPiiMap(analyzedText);
      const { response } = await reconcileRequest(
        replyText,
        analysis.projectType,
        prevItems,
        effectiveRequestPiiMap,
      );
      const changed = response.items.filter((item, idx) => {
        const before = prevItems[idx];
        return (
          before &&
          (item.status !== before.status ||
            item.value !== before.value ||
            item.evidence?.quote !== before.evidence?.quote)
        );
      }).length;

      setAnalysis({
        ...analysis,
        items: response.items,
        questions: response.questions,
      });
      setConflicts(response.conflicts);
      setPromotedCount(changed);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setReconcileError(err.message);
      } else {
        setReconcileError("Something went wrong while reconciling the client reply.");
      }
    } finally {
      setReconciling(false);
    }
  }

  function handleKeepConflictExisting(slot: string) {
    setConflicts((prev) => keepConflictExisting(prev, slot));
  }

  function handleAcceptConflictReply(conflict: Conflict) {
    if (!analysis) return;
    const next = acceptConflictReply(analysis.items, ledgerHistory, conflicts, conflict);
    setAnalysis({ ...analysis, items: next.items });
    setLedgerHistory(next.history);
    setConflicts(next.conflicts);
  }

  const visibleQuestions = analysis
    ? analysis.questions.filter((q) => !dismissedQuestionIds.includes(q.id))
    : [];
  const counts = analysis ? computeLedgerCounts(analysis.items) : null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-slate-900 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <BriefHeader
        projectType={analysis?.projectType ?? null}
        mode={analysis?.mode ?? null}
        counts={counts}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6"
      >
        <RequestInput
          text={text}
          projectType={projectType}
          loading={loading}
          error={error}
          onTextChange={setText}
          onProjectTypeChange={setProjectType}
          onSubmit={() => void handleAnalyze()}
          onLoadSample={() => {
            setText(SAMPLE_REQUEST_TEXT);
            setError(null);
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 shadow-2xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-800">
            <input
              type="checkbox"
              checked={draftOptIn}
              onChange={(e) => handleToggleDraftOptIn(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span>Save draft locally on this device (opt-in, never sent to server)</span>
          </label>
          {(draftOptIn || analysis || text) && (
            <button
              type="button"
              onClick={handleClearDraft}
              className="rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Clear draft
            </button>
          )}
        </div>

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-xs"
          >
            <span
              aria-hidden="true"
              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900"
            />
            <span>
              Analyzing request… Masking PII locally, verifying spans, and probing interpretations.
            </span>
          </div>
        )}

        {analysis ? (
          <>
            {analysis.mode === "rules_only" && (
              <div
                role="status"
                className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
              >
                <span className="font-semibold">Rules-only fallback mode:</span> LLM extraction and
                divergence probing are currently unavailable or offline. Vague terms, schema gaps,
                and template client questions are still surfaced deterministically without inventing
                facts.
              </div>
            )}
            <div
              data-testid="three-pane-workspace"
              className={`grid grid-cols-1 gap-5 lg:grid-cols-12 ${loading ? "opacity-60" : ""}`}
            >
              <div className="lg:col-span-4">
                <HighlightedRequest
                  text={analyzedText}
                  items={analysis.items}
                  vagueHits={analysis.vagueHits}
                  activeSlot={activeSlot}
                  onActiveSlotChange={setActiveSlot}
                />
              </div>

              <div className="lg:col-span-4">
                <LedgerPane
                  items={analysis.items}
                  history={ledgerHistory}
                  rejected={analysis.rejected}
                  activeSlot={activeSlot}
                  onActiveSlotChange={setActiveSlot}
                  onEditItem={handleEditItem}
                  onRevertItem={handleRevertItem}
                />
              </div>

              <div className="lg:col-span-4">
                <BriefEditorPane
                  items={analysis.items}
                  questions={visibleQuestions}
                  dismissedCount={dismissedQuestionIds.length}
                  onDismissQuestion={handleDismissQuestion}
                  onRestoreQuestions={() => setDismissedQuestionIds([])}
                />
              </div>
            </div>
            <ReplyReconcilePane
              replyText={replyText}
              loading={reconciling}
              error={reconcileError}
              items={analysis.items}
              conflicts={conflicts}
              promotedCount={promotedCount}
              onReplyTextChange={setReplyText}
              onReconcile={() => void handleReconcile()}
              onKeepExisting={handleKeepConflictExisting}
              onAcceptReply={handleAcceptConflictReply}
            />
          </>
        ) : loading ? (
          <div aria-hidden="true" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {[0, 1, 2].map((col) => (
              <div
                key={col}
                className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="h-3 w-28 rounded bg-slate-200" />
                <div className="mt-4 space-y-2.5">
                  <div className="h-3 w-full rounded bg-slate-100" />
                  <div className="h-3 w-5/6 rounded bg-slate-100" />
                  <div className="h-3 w-2/3 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
            <h2 className="text-sm font-semibold text-slate-800">
              Three-pane review appears here after analysis
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Paste a client request above (or click &ldquo;Try sample request&rdquo;) and run
              analysis to inspect Original Request, Decision Ledger, and Draft Brief side by side.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
