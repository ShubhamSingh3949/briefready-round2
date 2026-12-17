"use client";

import {
  ChevronLeft,
  ChevronRight,
  FileText,
  PencilLine,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { buildHighlightedSegments } from "@/lib/evidence-matcher";
import type { EvidenceSpan } from "@/lib/types";

interface OriginalRequestPaneProps {
  reviewedRequest: string;
  activeFindingTitle: string | null;
  activeSpans: EvidenceSpan[];
  activeSpanId: string | null;
  onSelectSpan: (spanId: string) => void;
  onClearHighlight: () => void;
  onEditRequest: () => void;
}

export function OriginalRequestPane({
  reviewedRequest,
  activeFindingTitle,
  activeSpans,
  activeSpanId,
  onSelectSpan,
  onClearHighlight,
  onEditRequest,
}: OriginalRequestPaneProps) {
  const activeMarkRef = useRef<HTMLElement | null>(null);

  const verifiedSpans = activeSpans.filter(
    (s) => s.verified && s.start !== null && s.end !== null,
  );
  const resolvedActiveId =
    activeSpanId && verifiedSpans.some((s) => s.id === activeSpanId)
      ? activeSpanId
      : (verifiedSpans[0]?.id ?? null);

  const activeIndex = verifiedSpans.findIndex((s) => s.id === resolvedActiveId);
  const activeSpan = activeIndex >= 0 ? verifiedSpans[activeIndex] : null;

  useEffect(() => {
    if (resolvedActiveId && activeMarkRef.current) {
      activeMarkRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [resolvedActiveId, activeFindingTitle]);

  const segments = buildHighlightedSegments(
    reviewedRequest,
    verifiedSpans,
    resolvedActiveId,
  );

  const handleStep = (delta: -1 | 1) => {
    if (verifiedSpans.length === 0) return;
    const nextIdx =
      (Math.max(0, activeIndex) + delta + verifiedSpans.length) %
      verifiedSpans.length;
    onSelectSpan(verifiedSpans[nextIdx].id);
  };

  return (
    <section
      aria-labelledby="original-request-heading"
      className="rounded-xl border border-slate-200 bg-white shadow-xs flex flex-col lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-teal-700" aria-hidden="true" />
          <h2
            id="original-request-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Original Client Request
          </h2>
          <span className="text-xs text-slate-600">
            ({reviewedRequest.length.toLocaleString()} chars)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {verifiedSpans.length > 0 && (
            <button
              type="button"
              onClick={onClearHighlight}
              className="inline-flex items-center gap-1 rounded-md border border-amber-400 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-950 hover:bg-amber-100 cursor-pointer"
            >
              <X className="w-3 h-3" aria-hidden="true" />
              Clear highlight
            </button>
          )}
          <button
            type="button"
            onClick={onEditRequest}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <PencilLine className="w-3.5 h-3.5" aria-hidden="true" />
            Edit request
          </button>
        </div>
      </div>

      {activeSpan && (
        <div
          role="region"
          aria-label="Active evidence passage navigation"
          className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="space-y-0.5">
            <p className="font-semibold text-slate-900">
              {activeFindingTitle
                ? `Evidence: ${activeFindingTitle}`
                : "Highlighted evidence"}
            </p>
            <p className="text-[11px] text-slate-700 font-mono">
              Passage {activeIndex + 1} of {verifiedSpans.length} • Chars{" "}
              {activeSpan.start}–{activeSpan.end} •{" "}
              {activeSpan.matchType === "exact"
                ? "Exact match"
                : "Whitespace-normalized match"}
            </p>
          </div>
          {verifiedSpans.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous evidence passage"
                className="inline-flex items-center gap-0.5 rounded-md border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 hover:bg-amber-100 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next evidence passage"
                className="inline-flex items-center gap-0.5 rounded-md border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 hover:bg-amber-100 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      <div
        tabIndex={0}
        aria-label="Complete original client request text"
        className="overflow-y-auto p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap break-words font-normal"
      >
        {segments.map((seg, idx) => {
          if (!seg.highlighted) {
            return <span key={`${seg.start}-${idx}`}>{seg.text}</span>;
          }
          const isActiveMark =
            seg.active &&
            activeSpan &&
            seg.start >= (activeSpan.start ?? -1) &&
            seg.end <= (activeSpan.end ?? -1) &&
            (idx === 0 ||
              !segments[idx - 1].active ||
              segments[idx - 1].start < (activeSpan.start ?? 0));

          return (
            <mark
              key={`${seg.start}-${idx}`}
              ref={isActiveMark ? activeMarkRef : undefined}
              data-span-ids={seg.spanIds.join(",")}
              className={`rounded px-0.5 text-slate-950 ${
                seg.active
                  ? "bg-amber-300 ring-2 ring-amber-600 font-medium"
                  : "bg-amber-100 ring-1 ring-amber-300"
              }`}
            >
              {seg.text}
            </mark>
          );
        })}
      </div>
    </section>
  );
}
