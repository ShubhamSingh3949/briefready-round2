"use client";

import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS } from "@/lib/constants";
import type { FindingCategory, FindingStatus, QuestionPriority } from "@/lib/types";

export function StatusBadge({ status }: { status: FindingStatus }) {
  const styles: Record<FindingStatus, string> = {
    confirmed: "bg-emerald-50 text-emerald-900 border-emerald-300",
    unclear: "bg-amber-50 text-amber-950 border-amber-300",
    missing: "bg-rose-50 text-rose-900 border-rose-300",
  };

  const icons: Record<FindingStatus, React.ReactNode> = {
    confirmed: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    unclear: <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    missing: <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      {icons[status]}
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

export function CategoryBadge({ category }: { category: FindingCategory }) {
  return (
    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {CATEGORY_LABELS[category] ?? category}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: QuestionPriority }) {
  const styles: Record<QuestionPriority, string> = {
    high: "bg-rose-50 text-rose-900 border-rose-300",
    medium: "bg-amber-50 text-amber-950 border-amber-300",
    low: "bg-slate-100 text-slate-700 border-slate-300",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${styles[priority]}`}
    >
      {PRIORITY_LABELS[priority] ?? priority} priority
    </span>
  );
}
