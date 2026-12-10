"use client";

import { useState } from "react";
import type { AnalyzeResponse, ProjectType } from "@/contracts";
import { analyzeRequest, ClientApiError } from "@/lib/client/api";
import { computeLedgerCounts } from "@/lib/client/counts";
import { STATUS_META } from "@/lib/client/labels";
import { BriefHeader } from "./BriefHeader";
import { BriefPreviewPane } from "./BriefPreviewPane";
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
            <section
              aria-labelledby="original-pane-heading"
              className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-4"
            >
              <div className="border-b border-slate-200 px-4 py-3">
                <h2
                  id="original-pane-heading"
                  className="text-xs font-semibold tracking-wider text-slate-700 uppercase"
                >
                  Original Request
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Client wording kept alongside the ledger.
                </p>
              </div>
              <div className="flex-1 p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900">
                  {analyzedText}
                </p>
              </div>
            </section>

            <section
              aria-labelledby="ledger-pane-heading"
              className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-4"
            >
              <div className="border-b border-slate-200 px-4 py-3">
                <h2
                  id="ledger-pane-heading"
                  className="text-xs font-semibold tracking-wider text-slate-700 uppercase"
                >
                  Decision Ledger
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {analysis.items.length} schema decisions checked against the text.
                </p>
              </div>
              <ul className="flex-1 space-y-2.5 p-4">
                {analysis.items.map((item) => {
                  const meta = STATUS_META[item.status];
                  const isActive = activeSlot === item.slot;
                  return (
                    <li
                      key={item.slot}
                      tabIndex={0}
                      onMouseEnter={() => setActiveSlot(item.slot)}
                      onMouseLeave={() => setActiveSlot(null)}
                      onFocus={() => setActiveSlot(item.slot)}
                      onBlur={() => setActiveSlot(null)}
                      className={`rounded-lg border border-slate-200 border-l-4 p-3 transition ${
                        meta.cardBorderClass
                      } ${isActive ? "ring-2 ring-slate-900" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                        >
                          <span aria-hidden="true">{meta.symbol}</span>
                          <span>{meta.label}</span>
                        </span>
                      </div>
                      {item.value && <p className="mt-1 text-sm text-slate-800">{item.value}</p>}
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="lg:col-span-4">
              <BriefPreviewPane items={analysis.items} questions={analysis.questions} />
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
