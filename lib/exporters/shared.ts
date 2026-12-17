import { CATEGORY_LABELS, PRIORITY_LABELS } from "../constants";
import type { EvidenceSpan, Finding, ReviewResult } from "../types";

export interface ExportDocumentData {
  title: string;
  generatedDate: string;
  isoTimestamp: string;
  overview: string;
  deliverables: string[];
  confirmedDetails: string[];
  timeline: string;
  constraintsAndBudget: string;
  responsibilities: string;
  toBeConfirmed: string[];
  confirmedFindings: Finding[];
  unclearFindings: Finding[];
  missingFindings: Finding[];
  checklist: ReviewResult["checklist"];
  questions: ReviewResult["questions"];
  evidenceRefs: Array<{
    findingTitle: string;
    status: Finding["status"];
    spans: EvidenceSpan[];
  }>;
  originalRequest: string;
}

export function buildExportData(
  result: ReviewResult,
  originalRequest: string,
  now: Date = new Date(),
): ExportDocumentData {
  const confirmedFindings = result.findings.filter(
    (f) => f.status === "confirmed",
  );
  const unclearFindings = result.findings.filter((f) => f.status === "unclear");
  const missingFindings = result.findings.filter((f) => f.status === "missing");

  const evidenceRefs = result.findings
    .filter((f) => f.status !== "missing" && f.evidenceSpans.some((s) => s.verified))
    .map((f) => ({
      findingTitle: f.title,
      status: f.status,
      spans: f.evidenceSpans.filter((s) => s.verified),
    }));

  const generatedDate = now.toISOString().slice(0, 10);

  return {
    title: "BriefReady — Project Brief Draft",
    generatedDate,
    isoTimestamp: now.toISOString(),
    overview: result.brief.overview.trim() || "To be confirmed",
    deliverables:
      result.brief.deliverables.length > 0
        ? result.brief.deliverables.map((d) => d.trim() || "To be confirmed")
        : ["To be confirmed"],
    confirmedDetails: result.brief.confirmedDetails
      .map((d) => d.trim())
      .filter(Boolean),
    timeline: result.brief.timeline.trim() || "To be confirmed",
    constraintsAndBudget:
      result.brief.constraintsAndBudget.trim() || "To be confirmed",
    responsibilities: result.brief.responsibilities.trim() || "To be confirmed",
    toBeConfirmed:
      result.brief.toBeConfirmed.length > 0
        ? result.brief.toBeConfirmed.map((t) => t.trim()).filter(Boolean)
        : [],
    confirmedFindings,
    unclearFindings,
    missingFindings,
    checklist: result.checklist,
    questions: result.questions,
    evidenceRefs,
    originalRequest,
  };
}

export function formatFindingMeta(f: Finding): string {
  return CATEGORY_LABELS[f.category] ?? f.category;
}

export function formatPriorityLabel(priority: string): string {
  return PRIORITY_LABELS[priority] ?? priority;
}

export function getExportFilename(
  ext: "pdf" | "md" | "docx",
  date: Date = new Date(),
): string {
  const stamp = date.toISOString().slice(0, 10);
  return `briefready-brief-${stamp}.${ext}`;
}
