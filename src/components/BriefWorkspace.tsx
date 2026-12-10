"use client";

import { useState } from "react";
import type { AnalyzeResponse, ProjectType } from "@/contracts";
import { analyzeRequest, ClientApiError } from "@/lib/client/api";
import { computeLedgerCounts } from "@/lib/client/counts";
import {
  applyBuilderEdit,
  dismissQuestionId,
  type LedgerHistory,
  revertBuilderEdit,
} from "@/lib/client/ledger-state";
import { BriefEditorPane } from "./BriefEditorPane";
import { BriefHeader } from "./BriefHeader";
import { HighlightedRequest } from "./HighlightedRequest";
import { LedgerPane } from "./LedgerPane";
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
  const [ledgerHistory, setLedgerHistory] = useState<LedgerHistory>({});
  const [dismissedQuestionIds, setDismissedQuestionIds] = useState<string[]>([]);
  const [activeSlot, setActiveSlot] = useState<string | null>(null);

  async function handleAnalyze(overrideText?: string) {
    const input = overrideText ?? text;
    setLoading(true);
    setError(null);
    setActiveSlot(null);

    try {
      const { response } = await analyzeRequest(input, projectType || undefined);
      setAnalysis(response);
      setAnalyzedText(input);
      setLedgerHistory({});
      setDismissedQuestionIds([]);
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

  const visibleQuestions = analysis
    ? analysis.questions.filter((q) => !dismissedQuestionIds.includes(q.id))
    : [];
  const counts = analysis ? computeLedgerCounts(analysis.items) : null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <BriefHeader
        projectType={analysis?.projectType ?? null}
        mode={analysis?.mode ?? null}
        counts={counts}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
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

        {analysis ? (
          <div
            data-testid="three-pane-workspace"
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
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
