"use client";

import {
  buildExportData,
  formatFindingMeta,
  formatPriorityLabel,
} from "@/lib/exporters/shared";
import type { ReviewResult } from "@/lib/types";

interface PrintableBriefProps {
  reviewResult: ReviewResult;
  originalRequest: string;
}

export function PrintableBrief({
  reviewResult,
  originalRequest,
}: PrintableBriefProps) {
  const data = buildExportData(reviewResult, originalRequest);

  return (
    <article
      aria-label="Printable brief layout"
      className="hidden print:block text-black bg-white p-0 space-y-5 text-[11pt] leading-snug"
    >
      <header className="border-b-2 border-slate-800 pb-3">
        <h1 className="text-xl font-bold text-black">{data.title}</h1>
        <p className="text-xs text-slate-700 mt-1">
          Generated: {data.generatedDate} | {data.confirmedFindings.length}{" "}
          Confirmed, {data.unclearFindings.length} Unclear,{" "}
          {data.missingFindings.length} Missing
        </p>
        <p className="text-xs text-slate-700">
          Unresolved items remain marked &ldquo;To be confirmed&rdquo;. User review is
          required before sharing with a client.
        </p>
      </header>

      <section className="break-inside-avoid space-y-1.5">
        <h2 className="text-sm font-bold uppercase tracking-wide border-b border-slate-400 pb-1">
          1. Project Overview (Confirmed)
        </h2>
        <p className="whitespace-pre-wrap">{data.overview}</p>
      </section>

      <section className="break-inside-avoid space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide border-b border-slate-400 pb-1">
          2. Confirmed Requirements
        </h2>
        <div>
          <h3 className="text-xs font-bold">Deliverables</h3>
          <ul className="list-disc pl-5">
            {data.deliverables.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </div>
        {data.confirmedDetails.length > 0 && (
          <div>
            <h3 className="text-xs font-bold">Features &amp; Scope Notes</h3>
            <ul className="list-disc pl-5">
              {data.confirmedDetails.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h3 className="text-xs font-bold">Timeline &amp; Dates</h3>
          <p className="whitespace-pre-wrap">{data.timeline}</p>
        </div>
        <div>
          <h3 className="text-xs font-bold">Constraints &amp; Budget</h3>
          <p className="whitespace-pre-wrap">{data.constraintsAndBudget}</p>
        </div>
        <div>
          <h3 className="text-xs font-bold">Responsibilities</h3>
          <p className="whitespace-pre-wrap">{data.responsibilities}</p>
        </div>
      </section>

      <section className="break-inside-avoid space-y-1.5">
        <h2 className="text-sm font-bold uppercase tracking-wide border-b border-slate-400 pb-1">
          3. Unclear Requirements (To Be Confirmed)
        </h2>
        {data.unclearFindings.length === 0 ? (
          <p>None flagged.</p>
        ) : (
          <ul className="list-disc pl-5 space-y-1">
            {data.unclearFindings.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong> ({formatFindingMeta(item)}) — To be
                confirmed: {item.clarificationNeeded || item.detail}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="break-inside-avoid space-y-1.5">
        <h2 className="text-sm font-bold uppercase tracking-wide border-b border-slate-400 pb-1">
          4. Missing Information (To Be Confirmed)
        </h2>
        {data.missingFindings.length === 0 ? (
          <p>None flagged.</p>
        ) : (
          <ul className="list-disc pl-5 space-y-1">
            {data.missingFindings.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong> ({formatFindingMeta(item)}) — To be
                confirmed: {item.clarificationNeeded || item.detail}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="break-inside-avoid space-y-1.5">
        <h2 className="text-sm font-bold uppercase tracking-wide border-b border-slate-400 pb-1">
          5. Deliverables Checklist (Confirmed Only)
        </h2>
        {data.checklist.length === 0 ? (
          <p>[ ] To be confirmed (no explicit deliverables confirmed yet)</p>
        ) : (
          <ul className="list-none pl-1 space-y-1">
            {data.checklist.map((item) => (
              <li key={item.id}>
                [{item.checked ? "x" : " "}] {item.text}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="break-inside-avoid space-y-1.5">
        <h2 className="text-sm font-bold uppercase tracking-wide border-b border-slate-400 pb-1">
          6. Client Clarification Questions
        </h2>
        {data.questions.length === 0 ? (
          <p>No open questions listed.</p>
        ) : (
          <ol className="list-decimal pl-5 space-y-1">
            {data.questions.map((q) => (
              <li key={q.id}>
                <strong>[{formatPriorityLabel(q.priority)}]</strong>{" "}
                {q.question}
                {q.reason ? ` — ${q.reason}` : ""}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="break-inside-avoid space-y-1.5">
        <h2 className="text-sm font-bold uppercase tracking-wide border-b border-slate-400 pb-1">
          7. Original Client Request
        </h2>
        <pre className="whitespace-pre-wrap font-sans text-xs border border-slate-300 p-3">
          {data.originalRequest}
        </pre>
      </section>
    </article>
  );
}
