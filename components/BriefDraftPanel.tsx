"use client";

import { Info, Plus, Trash2 } from "lucide-react";
import {
  formatBriefSectionText,
  formatCompleteBriefText,
} from "@/lib/brief-builder";
import type { BriefSections, ChecklistItem, ClientQuestion } from "@/lib/types";
import { CopyButton } from "./CopyButton";

interface BriefDraftPanelProps {
  brief: BriefSections;
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  onChangeBrief: (next: BriefSections) => void;
}

function EditableListSection({
  title,
  emptyLabel,
  items,
  onChange,
  copyTitle,
  badgeText,
}: {
  title: string;
  emptyLabel: string;
  items: string[];
  onChange: (next: string[]) => void;
  copyTitle: string;
  badgeText?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {badgeText && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
              {badgeText}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange([...items, ""])}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add line
          </button>
          <CopyButton
            label="Copy section"
            getText={() =>
              formatBriefSectionText(
                copyTitle,
                items.length > 0 ? items : [emptyLabel],
              )
            }
          />
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-600 italic">{emptyLabel}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <input
                type="text"
                aria-label={`${title} item ${idx + 1}`}
                value={item}
                onChange={(e) =>
                  onChange(
                    items.map((v, i) => (i === idx ? e.target.value : v)),
                  )
                }
                placeholder="Enter item..."
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-sm text-slate-800 focus:bg-white focus:border-teal-600"
              />
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                aria-label={`Remove ${title} item ${idx + 1}`}
                className="rounded-md p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BriefDraftPanel({
  brief,
  checklist,
  questions,
  onChangeBrief,
}: BriefDraftPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-start gap-2 text-xs text-slate-700 max-w-xl">
          <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Built from <strong>Confirmed</strong> details only. Any missing or
            unclear details remain explicitly marked{" "}
            <strong>To be confirmed</strong> until you approve them.
          </span>
        </div>
        <CopyButton
          variant="primary"
          size="md"
          label="Copy complete brief"
          copiedLabel="Complete brief copied"
          getText={() => formatCompleteBriefText(brief, checklist, questions)}
        />
      </div>

      {/* Confirmed Overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="brief-overview"
            className="text-sm font-semibold text-slate-900"
          >
            Confirmed Overview
          </label>
          <CopyButton
            label="Copy section"
            getText={() =>
              formatBriefSectionText(
                "CONFIRMED OVERVIEW",
                brief.overview || "To be confirmed",
              )
            }
          />
        </div>
        <textarea
          id="brief-overview"
          rows={3}
          value={brief.overview}
          onChange={(e) =>
            onChangeBrief({ ...brief, overview: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-teal-600"
        />
      </div>

      <EditableListSection
        title="Confirmed Deliverables"
        copyTitle="CONFIRMED DELIVERABLES"
        emptyLabel="To be confirmed"
        items={brief.deliverables}
        onChange={(deliverables) => onChangeBrief({ ...brief, deliverables })}
      />

      <EditableListSection
        title="Confirmed Features & Scope Notes"
        copyTitle="CONFIRMED FEATURES & SCOPE NOTES"
        emptyLabel="No extra confirmed scope notes yet (To be confirmed)"
        items={brief.confirmedDetails}
        onChange={(confirmedDetails) =>
          onChangeBrief({ ...brief, confirmedDetails })
        }
      />

      {/* Timeline & Dates */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="brief-timeline"
            className="text-sm font-semibold text-slate-900"
          >
            Timeline &amp; Dates
          </label>
          <CopyButton
            label="Copy section"
            getText={() =>
              formatBriefSectionText(
                "TIMELINE & DATES",
                brief.timeline || "To be confirmed",
              )
            }
          />
        </div>
        <textarea
          id="brief-timeline"
          rows={2}
          value={brief.timeline}
          onChange={(e) =>
            onChangeBrief({ ...brief, timeline: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-teal-600"
        />
      </div>

      {/* Constraints & Budget */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="brief-constraints"
            className="text-sm font-semibold text-slate-900"
          >
            Constraints &amp; Budget
          </label>
          <CopyButton
            label="Copy section"
            getText={() =>
              formatBriefSectionText(
                "CONSTRAINTS & BUDGET",
                brief.constraintsAndBudget || "To be confirmed",
              )
            }
          />
        </div>
        <textarea
          id="brief-constraints"
          rows={2}
          value={brief.constraintsAndBudget}
          onChange={(e) =>
            onChangeBrief({ ...brief, constraintsAndBudget: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-teal-600"
        />
      </div>

      {/* Responsibilities */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="brief-responsibilities"
            className="text-sm font-semibold text-slate-900"
          >
            Responsibilities
          </label>
          <CopyButton
            label="Copy section"
            getText={() =>
              formatBriefSectionText(
                "RESPONSIBILITIES",
                brief.responsibilities || "To be confirmed",
              )
            }
          />
        </div>
        <textarea
          id="brief-responsibilities"
          rows={2}
          value={brief.responsibilities}
          onChange={(e) =>
            onChangeBrief({ ...brief, responsibilities: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-teal-600"
        />
      </div>

      <EditableListSection
        title="Unresolved Details"
        badgeText="To be confirmed"
        copyTitle="UNRESOLVED / TO BE CONFIRMED"
        emptyLabel="No unresolved details listed."
        items={brief.toBeConfirmed}
        onChange={(toBeConfirmed) => onChangeBrief({ ...brief, toBeConfirmed })}
      />
    </div>
  );
}
