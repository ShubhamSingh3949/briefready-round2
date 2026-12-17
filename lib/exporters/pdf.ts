import { jsPDF } from "jspdf";
import type { ReviewResult } from "../types";
import {
  buildExportData,
  formatFindingMeta,
  formatPriorityLabel,
} from "./shared";

/**
 * Normalizes characters not covered by built-in PDF Helvetica WinAnsi encoding
 * so exported PDFs never show garbled glyphs.
 */
function toPdfSafeText(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x09\x0A\x20-\xFF]/g, " ");
}

export function generateBriefPdfBytes(
  result: ReviewResult,
  originalRequest: string,
  now: Date = new Date(),
): ArrayBuffer {
  const data = buildExportData(result, originalRequest, now);
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 18;
  let y = 16;

  const ensureSpace = (heightMm: number) => {
    if (y + heightMm > bottomLimit) {
      doc.addPage();
      y = 18;
    }
  };

  const writeWrapped = (
    text: string,
    options: {
      size?: number;
      bold?: boolean;
      color?: [number, number, number];
      indent?: number;
      lineHeight?: number;
      gapAfter?: number;
    } = {},
  ) => {
    const size = options.size ?? 10;
    const bold = options.bold ?? false;
    const color = options.color ?? [30, 41, 59];
    const indent = options.indent ?? 0;
    const lineHeight = options.lineHeight ?? 4.8;
    const gapAfter = options.gapAfter ?? 1.5;

    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);

    const safe = toPdfSafeText(text);
    const lines = doc.splitTextToSize(safe, maxWidth - indent) as string[];

    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
    y += gapAfter;
  };

  const writeSectionHeading = (heading: string) => {
    ensureSpace(12);
    y += 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 118, 110);
    doc.text(toPdfSafeText(heading), margin, y);
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  // Branding Header
  doc.setFillColor(15, 118, 110);
  doc.rect(margin, y, maxWidth, 1.5, "F");
  y += 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text("BriefReady - Project Brief Draft", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Generated: ${data.generatedDate}  |  Findings: ${data.confirmedFindings.length} Confirmed, ${data.unclearFindings.length} Unclear, ${data.missingFindings.length} Missing`,
    margin,
    y,
  );
  y += 4.5;
  doc.text(
    "Unresolved items remain marked 'To be confirmed'. User review is required before sending to a client.",
    margin,
    y,
  );
  y += 5;

  // 1. Project Overview
  writeSectionHeading("1. Project Overview (Confirmed)");
  writeWrapped(data.overview, { size: 10, gapAfter: 2 });

  // 2. Confirmed Requirements
  writeSectionHeading("2. Confirmed Requirements");
  writeWrapped("Deliverables:", { bold: true, size: 10, gapAfter: 1 });
  for (const d of data.deliverables) {
    writeWrapped(`- ${d}`, { size: 9.5, indent: 3, gapAfter: 1 });
  }

  if (data.confirmedDetails.length > 0) {
    writeWrapped("Features & Scope Notes:", { bold: true, size: 10, gapAfter: 1 });
    for (const item of data.confirmedDetails) {
      writeWrapped(`- ${item}`, { size: 9.5, indent: 3, gapAfter: 1 });
    }
  }

  writeWrapped("Timeline & Dates:", { bold: true, size: 10, gapAfter: 0.5 });
  writeWrapped(data.timeline, { size: 9.5, indent: 3, gapAfter: 1.5 });

  writeWrapped("Constraints & Budget:", { bold: true, size: 10, gapAfter: 0.5 });
  writeWrapped(data.constraintsAndBudget, { size: 9.5, indent: 3, gapAfter: 1.5 });

  writeWrapped("Responsibilities:", { bold: true, size: 10, gapAfter: 0.5 });
  writeWrapped(data.responsibilities, { size: 9.5, indent: 3, gapAfter: 2 });

  // 3. Unclear Requirements
  writeSectionHeading("3. Unclear Requirements (To Be Confirmed)");
  if (data.unclearFindings.length === 0) {
    writeWrapped("None flagged.", { size: 9.5, color: [100, 116, 139] });
  } else {
    for (const item of data.unclearFindings) {
      writeWrapped(
        `- ${item.title} [${formatFindingMeta(item)}] - To be confirmed`,
        { bold: true, size: 9.5, indent: 2, gapAfter: 0.5 },
      );
      writeWrapped(`Detail: ${item.detail}`, {
        size: 9,
        indent: 6,
        gapAfter: 0.5,
      });
      writeWrapped(
        `Clarification needed: ${item.clarificationNeeded || "Clarify with client."}`,
        { size: 9, indent: 6, color: [146, 64, 14], gapAfter: 1.5 },
      );
    }
  }

  // 4. Missing Information
  writeSectionHeading("4. Missing Information (To Be Confirmed)");
  if (data.missingFindings.length === 0) {
    writeWrapped("None flagged.", { size: 9.5, color: [100, 116, 139] });
  } else {
    for (const item of data.missingFindings) {
      writeWrapped(
        `- ${item.title} [${formatFindingMeta(item)}] - To be confirmed`,
        { bold: true, size: 9.5, indent: 2, gapAfter: 0.5 },
      );
      writeWrapped(
        `Decision needed: ${item.clarificationNeeded || item.detail}`,
        { size: 9, indent: 6, color: [159, 18, 57], gapAfter: 1.5 },
      );
    }
  }

  // 5. Deliverables Checklist
  writeSectionHeading("5. Deliverables Checklist (Confirmed Only)");
  if (data.checklist.length === 0) {
    writeWrapped(
      "[ ] To be confirmed (no explicit deliverables confirmed yet)",
      { size: 9.5, indent: 2 },
    );
  } else {
    for (const item of data.checklist) {
      writeWrapped(`[${item.checked ? "x" : " "}] ${item.text}`, {
        size: 9.5,
        indent: 2,
        gapAfter: 1,
      });
    }
  }

  // 6. Client Clarification Questions
  writeSectionHeading("6. Client Clarification Questions");
  if (data.questions.length === 0) {
    writeWrapped("No open questions listed.", {
      size: 9.5,
      color: [100, 116, 139],
    });
  } else {
    data.questions.forEach((q, idx) => {
      writeWrapped(
        `${idx + 1}. [${formatPriorityLabel(q.priority)}] ${q.question || "To be completed"}`,
        { bold: true, size: 9.5, indent: 2, gapAfter: 0.5 },
      );
      if (q.reason) {
        writeWrapped(`Why it matters: ${q.reason}`, {
          size: 8.8,
          indent: 6,
          color: [71, 85, 105],
          gapAfter: 1.5,
        });
      }
    });
  }

  // 7. Verified Evidence References
  writeSectionHeading("7. Verified Evidence References");
  if (data.evidenceRefs.length === 0) {
    writeWrapped("No verified source passages attached.", {
      size: 9.5,
      color: [100, 116, 139],
    });
  } else {
    for (const ref of data.evidenceRefs) {
      writeWrapped(`${ref.findingTitle} (${ref.status.toUpperCase()})`, {
        bold: true,
        size: 9.2,
        indent: 2,
        gapAfter: 0.5,
      });
      for (const span of ref.spans) {
        const range =
          span.start !== null && span.end !== null
            ? `Chars ${span.start}-${span.end}`
            : "Verified";
        writeWrapped(
          `[${range}] "${span.matchedPassage ?? span.quote}"`,
          { size: 8.6, indent: 5, color: [51, 65, 85], gapAfter: 1 },
        );
      }
    }
  }

  // Add page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "BriefReady - Evidence-Backed Project Brief",
      margin,
      pageHeight - 9,
    );
    doc.text(
      `Page ${p} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 9,
      { align: "right" },
    );
  }

  return doc.output("arraybuffer");
}
