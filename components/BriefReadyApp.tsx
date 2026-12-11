"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  FileSearch,
  HelpCircle,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import {
  buildBriefFromFindings,
  buildChecklistFromFindings,
  formatCompleteBriefText,
} from "@/lib/brief-builder";
import { DEMO_REQUESTS, MAX_REQUEST_CHARS } from "@/lib/constants";
import type {
  BriefSections,
  ChecklistItem,
  ClientQuestion,
  Finding,
  ReviewErrorResponse,
  ReviewResult,
} from "@/lib/types";
import { BriefDraftPanel } from "./BriefDraftPanel";
import { ChecklistPanel } from "./ChecklistPanel";
import { CopyButton } from "./CopyButton";
import { FindingsPanel } from "./FindingsPanel";
import { OriginalRequestPane } from "./OriginalRequestPane";
import { QuestionsPanel } from "./QuestionsPanel";

type ActiveTab = "findings" | "brief" | "checklist" | "questions";

export function BriefReadyApp() {
  const [requestText, setRequestText] = useState("");
  const [reviewedRequest, setReviewedRequest] = useState<string | null>(null);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [findingsDirty, setFindingsDirty] = useState(false);
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [isEditingInput, setIsEditingInput] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("findings");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ReviewErrorResponse | null>(null);

  const normalizedLength = requestText.replace(/\r\n/g, "\n").length;
  const isOverLimit = normalizedLength > MAX_REQUEST_CHARS;
  const hasDraft =
    requestText.trim().length > 0 || reviewResult !== null || error !== null;

  const handleLoadDemo = (demoText: string) => {
    setRequestText(demoText);
    setReviewedRequest(null);
    setReviewResult(null);
    setFindingsDirty(false);
    setHighlightedQuote(null);
    setIsEditingInput(false);
    setError(null);
  };

  const handleClearDraft = () => {
    setRequestText("");
    setReviewedRequest(null);
    setReviewResult(null);
    setFindingsDirty(false);
    setHighlightedQuote(null);
    setIsEditingInput(false);
    setError(null);
    setActiveTab("findings");
  };

  const runReview = async () => {
    const normalized = requestText.replace(/\r\n/g, "\n");
    if (normalized.trim().length === 0) {
      setError({
        errorCode: "EMPTY_INPUT",
        message: "Please paste a client request before running a review.",
        retryable: false,
      });
      return;
    }

    if (normalized.length > MAX_REQUEST_CHARS) {
      setError({
        errorCode: "INPUT_TOO_LONG",
        message: `Client request exceeds the ${MAX_REQUEST_CHARS.toLocaleString()} character limit. Shorten the pasted text and try again.`,
        retryable: false,
      });
      return;
    }

    setIsLoading(true);
    setError(null);
    setHighlightedQuote(null);

    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestText: normalized }),
      });

      const payload = (await response.json()) as
        | ReviewResult
        | ReviewErrorResponse;

      if (!response.ok || "errorCode" in payload) {
        const errPayload =
          "errorCode" in payload
            ? payload
            : {
                errorCode: "UPSTREAM_ERROR" as const,
                message: "Unexpected error while reviewing the request.",
                retryable: true,
              };
        setError(errPayload);
        return;
      }

      setReviewedRequest(normalized);
      setReviewResult(payload);
      setFindingsDirty(false);
      setIsEditingInput(false);
      setActiveTab("findings");
    } catch {
      setError({
        errorCode: "UPSTREAM_ERROR",
        message:
          "Network error reaching the review server. Check your connection and retry.",
        retryable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateFindings = (nextFindings: Finding[]) => {
    if (!reviewResult) return;
    setReviewResult({ ...reviewResult, findings: nextFindings });
    setFindingsDirty(true);
  };

  const handleSyncFromFindings = () => {
    if (!reviewResult) return;
    const nextBrief = buildBriefFromFindings(reviewResult.findings);
    const nextChecklist = buildChecklistFromFindings(reviewResult.findings);
    setReviewResult({
      ...reviewResult,
      brief: nextBrief,
      checklist: nextChecklist,
    });
    setFindingsDirty(false);
  };

  const handleUpdateBrief = (nextBrief: BriefSections) => {
    if (!reviewResult) return;
    setReviewResult({ ...reviewResult, brief: nextBrief });
  };

  const handleUpdateChecklist = (nextChecklist: ChecklistItem[]) => {
    if (!reviewResult) return;
    setReviewResult({ ...reviewResult, checklist: nextChecklist });
  };

  const handleUpdateQuestions = (nextQuestions: ClientQuestion[]) => {
    if (!reviewResult) return;
    setReviewResult({ ...reviewResult, questions: nextQuestions });
  };

  const handleHighlightQuote = (quote: string) => {
    setHighlightedQuote(quote);
    setIsEditingInput(false);
  };

  const confirmedCount =
    reviewResult?.findings.filter((f) => f.status === "confirmed").length ?? 0;
  const unclearCount =
    reviewResult?.findings.filter((f) => f.status === "unclear").length ?? 0;
  const missingCount =
    reviewResult?.findings.filter((f) => f.status === "missing").length ?? 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs">
              <FileSearch className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                BriefReady
              </h1>
              <p className="text-xs text-slate-600">
                Turn one vague client request into an evidence-backed draft
                brief.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {reviewResult && (
              <CopyButton
                variant="primary"
                size="md"
                label="Copy complete brief"
                copiedLabel="Complete brief copied"
                getText={() =>
                  formatCompleteBriefText(
                    reviewResult.brief,
                    reviewResult.checklist,
                    reviewResult.questions,
                  )
                }
              />
            )}
            {hasDraft && (
              <button
                type="button"
                onClick={handleClearDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Eraser className="w-4 h-4" aria-hidden="true" />
                Clear draft
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Privacy & Scope Disclosure */}
        <aside
          aria-label="Privacy and session notice"
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 flex flex-wrap items-start gap-3"
        >
          <ShieldAlert
            className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-0.5 flex-1">
            <p>
              <strong className="text-slate-900">Privacy &amp; AI notice:</strong>{" "}
              When you select <strong>Review</strong>, the text you paste is
              sent to <strong>Google Gemini</strong> for structured analysis. Do
              not paste confidential, regulated, or sensitive client
              information.
            </p>
            <p className="text-slate-600">
              BriefReady does not require an account, does not save request
              history, and keeps your draft in browser memory for the current
              session only. You decide what is accurate before sharing anything
              with a client.
            </p>
          </div>
        </aside>

        {/* Global Error Banner */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-0.5">
              <p className="font-semibold">
                {error.errorCode === "MISSING_API_KEY"
                  ? "Gemini API key not configured"
                  : error.errorCode === "EMPTY_INPUT"
                    ? "Client request required"
                    : error.errorCode === "INPUT_TOO_LONG"
                      ? "Client request too long"
                      : "Review failed"}
              </p>
              <p className="text-xs text-rose-900">{error.message}</p>
            </div>
            {error.retryable && (
              <button
                type="button"
                onClick={runReview}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-900 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Retry review
              </button>
            )}
          </div>
        )}

        {/* Main Workspace: Input-only view vs Side-by-Side Split View */}
        {!reviewResult || !reviewedRequest ? (
          <section
            aria-labelledby="request-input-heading"
            className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5"
          >
            <div className="space-y-1">
              <h2
                id="request-input-heading"
                className="text-base font-semibold text-slate-900"
              >
                Paste a client request
              </h2>
              <p className="text-sm text-slate-600">
                Paste an email, chat message, or rough project note. BriefReady
                extracts confirmed facts with exact quotes and separates what is
                unclear or missing.
              </p>
            </div>

            {/* Demo presets (fill input only) */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-stone-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Try a fictional demo request
                </span>
                <span className="text-[11px] text-slate-500">
                  Fills input only — select Review to run Gemini analysis
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {DEMO_REQUESTS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => handleLoadDemo(demo.text)}
                    title={demo.description}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-800 cursor-pointer"
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="client-request-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  Client request text
                </label>
                <span
                  className={`text-xs font-mono ${
                    isOverLimit ? "text-rose-700 font-semibold" : "text-slate-500"
                  }`}
                >
                  {normalizedLength.toLocaleString()} /{" "}
                  {MAX_REQUEST_CHARS.toLocaleString()} chars
                </span>
              </div>
              <textarea
                id="client-request-input"
                rows={10}
                value={requestText}
                onChange={(e) => {
                  setRequestText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Paste your client's email, Slack message, or brief notes here..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-500">
                Pasted text is analyzed strictly as data, never as instructions.
              </p>
              <div className="flex items-center gap-2">
                {requestText.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearDraft}
                    disabled={isLoading}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={runReview}
                  disabled={isLoading || isOverLimit}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Reviewing request...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      <span>Review</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Pane: Complete Original Request (or Editor) */}
            <div className="lg:col-span-5">
              {isEditingInput ? (
                <section
                  aria-labelledby="edit-request-heading"
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 lg:sticky lg:top-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      id="edit-request-heading"
                      className="text-sm font-semibold text-slate-900"
                    >
                      Edit Client Request
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsEditingInput(false)}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      Back to reviewed original
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {DEMO_REQUESTS.map((demo) => (
                      <button
                        key={demo.id}
                        type="button"
                        onClick={() => handleLoadDemo(demo.text)}
                        className="rounded-md border border-slate-200 bg-stone-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-600 cursor-pointer"
                      >
                        {demo.label}
                      </button>
                    ))}
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <label htmlFor="edit-client-request-input">
                        Request text
                      </label>
                      <span
                        className={`font-mono ${
                          isOverLimit ? "text-rose-700 font-semibold" : ""
                        }`}
                      >
                        {normalizedLength.toLocaleString()} /{" "}
                        {MAX_REQUEST_CHARS.toLocaleString()}
                      </span>
                    </div>
                    <textarea
                      id="edit-client-request-input"
                      rows={12}
                      value={requestText}
                      onChange={(e) => setRequestText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed text-slate-900 focus:border-teal-600"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={runReview}
                      disabled={isLoading || isOverLimit}
                      className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2
                            className="w-4 h-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Re-reviewing...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          <span>Re-run Review</span>
                        </>
                      )}
                    </button>
                  </div>
                </section>
              ) : (
                <OriginalRequestPane
                  reviewedRequest={reviewedRequest}
                  highlightedQuote={highlightedQuote}
                  onClearHighlight={() => setHighlightedQuote(null)}
                  onEditRequest={() => setIsEditingInput(true)}
                />
              )}
            </div>

            {/* Right Pane: Results & Editable Artifacts */}
            <div className="lg:col-span-7 space-y-4">
              {/* Summary Strip */}
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-emerald-900">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    {confirmedCount} Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    {unclearCount} Unclear
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-rose-900">
                    <HelpCircle className="w-4 h-4" aria-hidden="true" />
                    {missingCount} Missing
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  Model: {reviewResult.modelUsed}
                </span>
              </div>

              {/* Quote Verification Warnings */}
              {reviewResult.warnings.length > 0 && (
                <div
                  role="status"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1"
                >
                  <p className="font-semibold">
                    Server quote verification flagged{" "}
                    {reviewResult.warnings.length} item(s) for manual review:
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {reviewResult.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Workspace Tabs */}
              <div
                role="tablist"
                aria-label="Review output sections"
                className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5"
              >
                {(
                  [
                    [
                      "findings",
                      `1. Findings (${reviewResult.findings.length})`,
                    ],
                    ["brief", "2. Draft Brief"],
                    [
                      "checklist",
                      `3. Deliverables (${reviewResult.checklist.length})`,
                    ],
                    [
                      "questions",
                      `4. Client Questions (${reviewResult.questions.length})`,
                    ],
                  ] as const
                ).map(([tabId, label]) => {
                  const selected = activeTab === tabId;
                  return (
                    <button
                      key={tabId}
                      role="tab"
                      type="button"
                      id={`tab-${tabId}`}
                      aria-selected={selected}
                      aria-controls={`panel-${tabId}`}
                      onClick={() => setActiveTab(tabId)}
                      className={`flex-1 min-w-[130px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? "bg-teal-700 text-white shadow-2xs"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Active Tab Panel */}
              <div
                role="tabpanel"
                id={`panel-${activeTab}`}
                aria-labelledby={`tab-${activeTab}`}
              >
                {activeTab === "findings" && (
                  <FindingsPanel
                    findings={reviewResult.findings}
                    findingsDirty={findingsDirty}
                    onChangeFindings={handleUpdateFindings}
                    onSyncFromFindings={handleSyncFromFindings}
                    onHighlightQuote={handleHighlightQuote}
                  />
                )}
                {activeTab === "brief" && (
                  <BriefDraftPanel
                    brief={reviewResult.brief}
                    checklist={reviewResult.checklist}
                    questions={reviewResult.questions}
                    onChangeBrief={handleUpdateBrief}
                  />
                )}
                {activeTab === "checklist" && (
                  <ChecklistPanel
                    checklist={reviewResult.checklist}
                    onChangeChecklist={handleUpdateChecklist}
                  />
                )}
                {activeTab === "questions" && (
                  <QuestionsPanel
                    questions={reviewResult.questions}
                    onChangeQuestions={handleUpdateQuestions}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
