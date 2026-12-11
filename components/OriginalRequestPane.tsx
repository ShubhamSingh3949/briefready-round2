"use client";

import { FileText, PencilLine, X } from "lucide-react";
import { useEffect, useRef } from "react";

interface OriginalRequestPaneProps {
  reviewedRequest: string;
  highlightedQuote: string | null;
  onClearHighlight: () => void;
  onEditRequest: () => void;
}

export function OriginalRequestPane({
  reviewedRequest,
  highlightedQuote,
  onClearHighlight,
  onEditRequest,
}: OriginalRequestPaneProps) {
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (highlightedQuote && markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightedQuote]);

  const matchIndex =
    highlightedQuote && highlightedQuote.length > 0
      ? reviewedRequest.indexOf(highlightedQuote)
      : -1;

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
          <span className="text-xs text-slate-500">
            ({reviewedRequest.length.toLocaleString()} chars)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {highlightedQuote && (
            <button
              type="button"
              onClick={onClearHighlight}
              className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-950 hover:bg-amber-100 cursor-pointer"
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

      {highlightedQuote && matchIndex === -1 && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          Selected quote could not be matched verbatim in the original text.
        </div>
      )}

      <div className="overflow-y-auto p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap break-words font-normal">
        {highlightedQuote && matchIndex !== -1 ? (
          <>
            <span>{reviewedRequest.slice(0, matchIndex)}</span>
            <mark
              ref={markRef}
              className="rounded bg-amber-200 px-0.5 text-slate-950 ring-2 ring-amber-400"
            >
              {reviewedRequest.slice(
                matchIndex,
                matchIndex + highlightedQuote.length,
              )}
            </mark>
            <span>
              {reviewedRequest.slice(matchIndex + highlightedQuote.length)}
            </span>
          </>
        ) : (
          reviewedRequest
        )}
      </div>
    </section>
  );
}
