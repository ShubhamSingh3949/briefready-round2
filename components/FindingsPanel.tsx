"use client";

import {
  AlertCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { CATEGORY_LABELS } from "@/lib/constants";
import type { Finding, FindingCategory, FindingStatus } from "@/lib/types";
import { CategoryBadge, StatusBadge } from "./StatusBadge";

interface FindingsPanelProps {
  findings: Finding[];
  findingsDirty: boolean;
  onChangeFindings: (next: Finding[]) => void;
  onSyncFromFindings: () => void;
  onHighlightQuote: (quote: string) => void;
}

type FilterOption = "all" | FindingStatus;

export function FindingsPanel({
  findings,
  findingsDirty,
  onChangeFindings,
  onSyncFromFindings,
  onHighlightQuote,
}: FindingsPanelProps) {
  const [filter, setFilter] = useState<FilterOption>("all");

  const counts = {
    all: findings.length,
    confirmed: findings.filter((f) => f.status === "confirmed").length,
    unclear: findings.filter((f) => f.status === "unclear").length,
    missing: findings.filter((f) => f.status === "missing").length,
  };

  const visibleFindings =
    filter === "all"
      ? findings
      : findings.filter((f) => f.status === filter);

  const updateFinding = (id: string, patch: Partial<Finding>) => {
    onChangeFindings(
      findings.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, ...patch };
        if (patch.status === "missing") {
          updated.quote = null;
          updated.quoteVerified = false;
          updated.quoteVerificationNote = null;
          updated.vaguePhrase = null;
        }
        return updated;
      }),
    );
  };

  const removeFinding = (id: string) => {
    onChangeFindings(findings.filter((item) => item.id !== id));
  };

  const addFinding = () => {
    const newItem: Finding = {
      id: `finding-custom-${Date.now()}`,
      category: "other",
      status: "unclear",
      title: "New review item",
      detail: "Describe what was found or needs clarification.",
      quote: null,
      quoteVerified: false,
      quoteVerificationNote: "Added manually by user.",
      vaguePhrase: null,
      clarificationNeeded: "Clarify with client.",
    };
    onChangeFindings([...findings, newItem]);
    setFilter("all");
  };

  return (
    <div className="space-y-4">
      {findingsDirty && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-300 bg-teal-50 px-4 py-3 text-sm text-teal-950"
        >
          <p className="font-medium">
            Findings were edited. Sync to update your Draft Brief and Deliverables Checklist.
          </p>
          <button
            type="button"
            onClick={onSyncFromFindings}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Sync brief &amp; checklist
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter findings by status"
        >
          {(
            [
              ["all", "All"],
              ["confirmed", "Confirmed"],
              ["unclear", "Unclear"],
              ["missing", "Missing"],
            ] as const
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={active}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {label} ({counts[key]})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={addFinding}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add finding
        </button>
      </div>

      {visibleFindings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
          No findings match this filter.
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleFindings.map((finding) => (
            <li
              key={finding.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={finding.status} />
                  <CategoryBadge category={finding.category} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`status-${finding.id}`}>
                    Status for {finding.title}
                  </label>
                  <select
                    id={`status-${finding.id}`}
                    value={finding.status}
                    onChange={(e) =>
                      updateFinding(finding.id, {
                        status: e.target.value as FindingStatus,
                      })
                    }
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                  >
                    <option value="confirmed">Status: Confirmed</option>
                    <option value="unclear">Status: Unclear</option>
                    <option value="missing">Status: Missing</option>
                  </select>

                  <label className="sr-only" htmlFor={`cat-${finding.id}`}>
                    Category for {finding.title}
                  </label>
                  <select
                    id={`cat-${finding.id}`}
                    value={finding.category}
                    onChange={(e) =>
                      updateFinding(finding.id, {
                        category: e.target.value as FindingCategory,
                      })
                    }
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => removeFinding(finding.id)}
                    aria-label={`Remove finding ${finding.title}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <label
                    htmlFor={`title-${finding.id}`}
                    className="block text-xs font-medium text-slate-500 mb-1"
                  >
                    Finding title
                  </label>
                  <input
                    id={`title-${finding.id}`}
                    type="text"
                    value={finding.title}
                    onChange={(e) =>
                      updateFinding(finding.id, { title: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:bg-white focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`detail-${finding.id}`}
                    className="block text-xs font-medium text-slate-500 mb-1"
                  >
                    Detail
                  </label>
                  <textarea
                    id={`detail-${finding.id}`}
                    rows={2}
                    value={finding.detail}
                    onChange={(e) =>
                      updateFinding(finding.id, { detail: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-sm text-slate-700 focus:bg-white focus:border-teal-600"
                  />
                </div>
              </div>

              {finding.status !== "missing" && finding.quote && finding.quoteVerified && (
                <div className="rounded-lg border border-slate-200 bg-stone-50 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Exact quote from original request (verified)
                    </span>
                    <button
                      type="button"
                      onClick={() => onHighlightQuote(finding.quote!)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Search className="w-3 h-3" aria-hidden="true" />
                      Locate in request
                    </button>
                  </div>
                  <blockquote className="border-l-2 border-teal-600 pl-3 text-xs italic text-slate-800 whitespace-pre-wrap">
                    &ldquo;{finding.quote}&rdquo;
                  </blockquote>
                </div>
              )}

              {finding.status !== "missing" && finding.quoteVerificationNote && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{finding.quoteVerificationNote}</span>
                </div>
              )}

              {finding.status === "missing" && (
                <div className="rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-2 text-xs text-rose-900">
                  No quote — this decision is absent from the original request.
                </div>
              )}

              {finding.vaguePhrase && (
                <div className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <span className="font-semibold">Flagged vague wording:</span>{" "}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-amber-950">
                    {finding.vaguePhrase}
                  </code>
                </div>
              )}

              {finding.status !== "confirmed" && (
                <div>
                  <label
                    htmlFor={`clarify-${finding.id}`}
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Decision needed / clarification
                  </label>
                  <input
                    id={`clarify-${finding.id}`}
                    type="text"
                    value={finding.clarificationNeeded ?? ""}
                    onChange={(e) =>
                      updateFinding(finding.id, {
                        clarificationNeeded: e.target.value,
                      })
                    }
                    placeholder="What needs to be confirmed with the client?"
                    className="w-full rounded-lg border border-amber-200 bg-amber-50/40 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-teal-600"
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
