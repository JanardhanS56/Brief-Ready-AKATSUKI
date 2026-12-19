"use client";

import example from "@/contracts/fixtures/bakery.json";
import { useEffect, useRef, useState } from "react";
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
import { PROJECT_TYPE_LABELS } from "@/lib/client/labels";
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
import { ClientQuestionsPane } from "./ClientQuestionsPane";
import { HighlightedRequest } from "./HighlightedRequest";
import {
  AlertMarkIcon,
  CheckIcon,
  InfoIcon,
  LockIcon,
  PencilIcon,
  QuestionMarkIcon,
} from "./Icons";
import { InfoDialog } from "./InfoDialog";
import { LedgerPane } from "./LedgerPane";
import { ReplyReconcilePane } from "./ReplyReconcilePane";
import { RequestHero } from "./RequestHero";
import { RequestInput, SAMPLE_REQUEST_TEXT } from "./RequestInput";
import { type WorkspaceTab, WorkspaceTabs } from "./WorkspaceTabs";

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

  // Presentation state (does not affect backend contracts or analysis logic)
  const [editingRequest, setEditingRequest] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("review");
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [confirmNewOpen, setConfirmNewOpen] = useState(false);
  const workspaceHeadingRef = useRef<HTMLHeadingElement>(null);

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
    setReplyText("");
    setConflicts([]);
    setPromotedCount(null);
    setReconcileError(null);
    setActiveSlot(null);
    setEditingRequest(false);
    setActiveTab("review");
    setError(null);
    setConfirmNewOpen(false);
  }

  function handleRequestNew() {
    const hasWork = Boolean(
      analysis ||
      text.trim() ||
      replyText.trim() ||
      Object.keys(ledgerHistory).length > 0 ||
      dismissedQuestionIds.length > 0,
    );
    if (hasWork) {
      setConfirmNewOpen(true);
    } else {
      handleClearDraft();
    }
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
      setEditingRequest(false);
      setActiveTab("review");
      window.requestAnimationFrame(() => {
        workspaceHeadingRef.current?.focus();
      });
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
        return Boolean(before && item.status === "confirmed" && before.status !== "confirmed");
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
  const inWorkspace = Boolean(analysis && !editingRequest);
  const projectHeadingLabel = analysis
    ? analysis.projectType === "other"
      ? "Project"
      : PROJECT_TYPE_LABELS[analysis.projectType]
    : "";

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[8px] focus:bg-[var(--primary)] focus:px-3.5 py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      <BriefHeader
        inWorkspace={inWorkspace}
        mode={analysis?.mode ?? null}
        onOpenHowItWorks={() => setHowItWorksOpen(true)}
        onOpenPrivacy={() => setPrivacyOpen(true)}
        onEditRequest={() => setEditingRequest(true)}
        onNewRequest={handleRequestNew}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-[1440px] px-4 pt-3 pb-12 sm:px-6 sm:pt-3 lg:px-[clamp(32px,4vw,72px)] lg:pb-16"
      >
        {!inWorkspace ? (
          <div className="mx-auto max-w-[1320px]">
            {editingRequest && analysis && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-2.5 text-sm">
                <span className="font-medium text-[var(--text-secondary)]">
                  Editing your request. Your current analysis stays intact until you re-analyze.
                </span>
                <button
                  type="button"
                  onClick={() => setEditingRequest(false)}
                  className="font-bold text-[var(--primary-text)] underline underline-offset-2 hover:text-[var(--primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  Back to brief
                </button>
              </div>
            )}

            {!editingRequest && (
              <RequestHero
                onPreview={
                  text || projectType || loading || analysis
                    ? undefined
                    : () => {
                        setAnalysis(example.response as AnalyzeResponse);
                        setText(example.text);
                        setAnalyzedText(example.text);
                        setRequestPiiMap([]);
                        setError(null);
                        setActiveTab("review");
                        window.requestAnimationFrame(() => workspaceHeadingRef.current?.focus());
                      }
                }
              />
            )}

            <div className={editingRequest ? "mt-2" : "mt-4 sm:mt-5"}>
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

              {/* Compact utility row underneath the request card */}
              <div className="mt-3.5 flex flex-col gap-2.5 px-1 text-[13px] text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <label
                    htmlFor="save-draft-opt-in"
                    className="inline-flex cursor-pointer items-center gap-2 font-medium text-[var(--heading)]"
                  >
                    <input
                      id="save-draft-opt-in"
                      name="save-draft-opt-in"
                      type="checkbox"
                      checked={draftOptIn}
                      onChange={(e) => handleToggleDraftOptIn(e.target.checked)}
                      className="h-4 w-4 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] accent-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    />
                    <span>Save draft on this device</span>
                  </label>

                  {(draftOptIn || analysis || text) && (
                    <button
                      type="button"
                      onClick={handleClearDraft}
                      className="text-xs font-semibold text-[var(--text-muted)] underline underline-offset-2 transition hover:text-[var(--missing)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      Clear draft
                    </button>
                  )}
                </div>

                <div className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <LockIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  <span>Supported personal details are masked before analysis</span>
                  <button
                    type="button"
                    onClick={() => setPrivacyOpen(true)}
                    aria-label="Learn more about privacy masking"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--primary-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                  >
                    <InfoIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {loading && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-4 flex items-center gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-medium text-[var(--text)] shadow-[0_2px_8px_rgb(var(--shadow-color)/0.06)]"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[var(--primary-soft)] border-t-[var(--primary)]"
                  />
                  <span>
                    Analyzing request… Masking supported personal details locally, verifying quotes,
                    and comparing interpretations.
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          analysis &&
          counts && (
            <div className="space-y-5">
              {/* Workspace heading + semantic status summary */}
              <div className="flex flex-col gap-3 pt-1 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                  <h1
                    ref={workspaceHeadingRef}
                    tabIndex={-1}
                    className="text-[clamp(32px,3.6vw,48px)] leading-[1.06] font-extrabold tracking-[-0.04em] text-[var(--heading)] focus:outline-none"
                  >
                    {projectHeadingLabel}{" "}
                    <span className="font-editorial text-[clamp(35px,3.9vw,52px)] font-normal tracking-[-0.02em] text-[var(--primary)] italic">
                      brief
                    </span>
                  </h1>
                  {(analysis.mode === "rules_only" || analysis.mode === "fixture") && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 sm:hidden">
                      {analysis.mode === "rules_only" && (
                        <span className="rounded-[6px] border border-[var(--unclear-border)] bg-[var(--unclear-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--unclear)]">
                          Rules-only fallback
                        </span>
                      )}
                      {analysis.mode === "fixture" && (
                        <span className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-secondary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--primary-text)]">
                          Example brief
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div
                  aria-label="Decision summary counts"
                  className="flex flex-wrap items-center gap-y-2 text-[14px] font-bold sm:text-[15px]"
                >
                  <span className="inline-flex items-center gap-1.5 text-[var(--confirmed)]">
                    <CheckIcon className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">{counts.confirmed} Confirmed</span>
                  </span>
                  <span aria-hidden="true" className="mx-3 h-4 w-px bg-[var(--divider)]" />
                  <span className="inline-flex items-center gap-1.5 text-[var(--unclear)]">
                    <QuestionMarkIcon className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">{counts.unclear} Unclear</span>
                  </span>
                  <span aria-hidden="true" className="mx-3 h-4 w-px bg-[var(--divider)]" />
                  <span className="inline-flex items-center gap-1.5 text-[var(--missing)]">
                    <AlertMarkIcon className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">{counts.missing} Missing</span>
                  </span>
                  {counts.userSet > 0 && (
                    <>
                      <span aria-hidden="true" className="mx-3 h-4 w-px bg-[var(--divider)]" />
                      <span className="inline-flex items-center gap-1.5 text-[var(--builder)]">
                        <PencilIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="tabular-nums">{counts.userSet} Builder decision</span>
                      </span>
                    </>
                  )}
                </div>
              </div>

              {analysis.mode === "rules_only" && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[var(--unclear-border)] bg-[var(--unclear-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--unclear)]"
                >
                  <span className="font-bold">Rules-only fallback mode:</span> LLM extraction and
                  divergence probing are currently unavailable or offline. Vague terms, schema gaps,
                  and template client questions are still surfaced deterministically without
                  inventing facts.
                </div>
              )}

              {/* Tab Navigation */}
              <WorkspaceTabs
                activeTab={activeTab}
                questionCount={visibleQuestions.length}
                conflictCount={conflicts.length}
                onTabChange={setActiveTab}
              />

              {/* Review Panel — kept mounted via CSS hidden to preserve TipTap editor & ledger state */}
              <div
                id="panel-review"
                role="tabpanel"
                aria-labelledby="tab-review"
                hidden={activeTab !== "review"}
                data-testid="review-workspace"
                className="grid grid-cols-1 items-start gap-7 pt-2 lg:grid-cols-[minmax(0,1.14fr)_minmax(0,1fr)] lg:gap-8 xl:gap-10"
              >
                <div className="min-w-0 space-y-7">
                  <HighlightedRequest
                    text={analyzedText}
                    items={analysis.items}
                    vagueHits={analysis.vagueHits}
                    activeSlot={activeSlot}
                    onActiveSlotChange={setActiveSlot}
                  />

                  <LedgerPane
                    key={analyzedText}
                    items={analysis.items}
                    history={ledgerHistory}
                    rejected={analysis.rejected}
                    activeSlot={activeSlot}
                    onActiveSlotChange={setActiveSlot}
                    onEditItem={handleEditItem}
                    onRevertItem={handleRevertItem}
                  />
                </div>

                <div className="min-w-0 lg:sticky lg:top-6">
                  <BriefEditorPane items={analysis.items} />
                </div>
              </div>

              {/* Client Questions Panel */}
              <div
                id="panel-questions"
                role="tabpanel"
                aria-labelledby="tab-questions"
                hidden={activeTab !== "questions"}
                className="mx-auto max-w-[920px] pt-2"
              >
                <ClientQuestionsPane
                  questions={visibleQuestions}
                  dismissedCount={dismissedQuestionIds.length}
                  onDismissQuestion={handleDismissQuestion}
                  onRestoreQuestions={() => setDismissedQuestionIds([])}
                />
              </div>

              {/* Client Reply Panel */}
              <div
                id="panel-reply"
                role="tabpanel"
                aria-labelledby="tab-reply"
                hidden={activeTab !== "reply"}
                className="mx-auto max-w-[920px] pt-2"
              >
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
              </div>
            </div>
          )
        )}
      </main>

      {/* How it works dialog */}
      <InfoDialog
        open={howItWorksOpen}
        title="How BriefReady works"
        subtitle="Turn a vague client message into an evidence-backed project brief."
        onClose={() => setHowItWorksOpen(false)}
      >
        <ol className="space-y-2.5">
          {[
            "Paste a request or click the teal folder to view an example brief.",
            "Analyze confirmed, unclear, and missing details against exact quotes.",
            "Review Reader A and Reader B interpretations where wording is vague.",
            "Copy prioritized client questions in a Friendly or Formal tone.",
            "Paste the client’s follow-up reply to reconcile updates and conflicts.",
            "Complete manual builder decisions and copy the finished project brief.",
          ].map((step, i) => (
            <li key={step} className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[var(--primary-soft)] text-[11px] font-bold text-[var(--primary-deep)] tabular-nums">
                {i + 1}
              </span>
              <span className="text-[var(--text)]">{step}</span>
            </li>
          ))}
        </ol>
      </InfoDialog>

      {/* Privacy dialog — strictly matches src/lib/privacy/mask.ts & draft-storage.ts */}
      <InfoDialog
        open={privacyOpen}
        title="Privacy & local masking"
        subtitle="What happens to your text before it leaves this browser."
        onClose={() => setPrivacyOpen(false)}
      >
        <p>
          Before sending text to{" "}
          <code className="rounded bg-[var(--surface-muted)] px-1 font-mono text-xs">
            /api/analyze
          </code>{" "}
          or{" "}
          <code className="rounded bg-[var(--surface-muted)] px-1 font-mono text-xs">
            /api/reconcile
          </code>
          , BriefReady masks supported personal details in your browser using deterministic pattern
          matching:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-[var(--text)]">
          <li>
            Email addresses (replaced with tokens like{" "}
            <code className="font-mono text-xs">[EMAIL_1]</code>)
          </li>
          <li>URLs (http/https/www links)</li>
          <li>Phone numbers (common international and local formats)</li>
          <li>Greeting and sign-off names (heuristic match, e.g. after “Hi” or “Regards,”)</li>
        </ul>
        <p>
          Tokens are restored locally in your browser when the response returns. The token mapping
          never leaves your browser.
        </p>
        <p>
          <strong className="text-[var(--heading)]">Stateless server &amp; local drafts:</strong>{" "}
          The server does not store or log request or reply text. Drafts are only saved on this
          device when you opt in using “Save draft on this device”.
        </p>
        <div className="rounded-[10px] border border-[var(--unclear-border)] bg-[var(--unclear-bg)]/60 p-3 text-xs text-[var(--unclear)]">
          <strong>Limitation:</strong> Masking is heuristic. Unusual names, addresses, company
          identifiers, or other sensitive details may not be caught automatically—review sensitive
          messages before analyzing.
        </div>
      </InfoDialog>

      {/* New request confirmation dialog */}
      <InfoDialog
        open={confirmNewOpen}
        title="Start a new request?"
        subtitle="This will clear the current request, decision ledger, draft edits, and client reply."
        onClose={() => setConfirmNewOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmNewOpen(false)}
              className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--heading)] transition hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              Keep working
            </button>
            <button
              type="button"
              onClick={handleClearDraft}
              className="rounded-[8px] bg-[var(--missing)] px-4 py-2 text-sm font-bold text-white transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--missing)]"
            >
              Clear and start new
            </button>
          </>
        }
      >
        <p>
          Your saved draft on this device (if enabled) will also be cleared so you start from a
          blank request. Copy your brief or questions first if you need to keep them.
        </p>
      </InfoDialog>
    </div>
  );
}
