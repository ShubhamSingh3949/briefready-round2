"use client";

import {
  ChevronDown,
  Download,
  FileCode2,
  FileText,
  Printer,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { generateBriefDocxBlob } from "@/lib/exporters/docx";
import { buildBriefMarkdown } from "@/lib/exporters/markdown";
import { generateBriefPdfBytes } from "@/lib/exporters/pdf";
import { getExportFilename } from "@/lib/exporters/shared";
import type { ReviewResult } from "@/lib/types";

interface ExportControlsProps {
  reviewResult: ReviewResult;
  originalRequest: string;
  onExportFeedback?: (feedback: {
    type: "success" | "error";
    message: string;
  }) => void;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportControls({
  reviewResult,
  originalRequest,
  onExportFeedback,
}: ExportControlsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [menuOpen]);

  const notify = (type: "success" | "error", message: string) => {
    onExportFeedback?.({ type, message });
  };

  const handleExportPdf = () => {
    setMenuOpen(false);
    setIsExporting("pdf");
    try {
      const bytes = generateBriefPdfBytes(reviewResult, originalRequest);
      const blob = new Blob([bytes], { type: "application/pdf" });
      triggerBlobDownload(blob, getExportFilename("pdf"));
      notify("success", "Downloaded current brief draft as PDF.");
    } catch {
      notify(
        "error",
        "Failed to generate PDF export. Try printing or copying the draft instead.",
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleExportMarkdown = () => {
    setMenuOpen(false);
    setIsExporting("md");
    try {
      const md = buildBriefMarkdown(reviewResult, originalRequest);
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      triggerBlobDownload(blob, getExportFilename("md"));
      notify("success", "Downloaded current brief draft as Markdown (.md).");
    } catch {
      notify("error", "Failed to generate Markdown export.");
    } finally {
      setIsExporting(null);
    }
  };

  const handleExportDocx = async () => {
    setMenuOpen(false);
    setIsExporting("docx");
    try {
      const blob = await generateBriefDocxBlob(reviewResult, originalRequest);
      triggerBlobDownload(blob, getExportFilename("docx"));
      notify("success", "Downloaded current brief draft as Word (.docx).");
    } catch {
      notify("error", "Failed to generate DOCX export.");
    } finally {
      setIsExporting(null);
    }
  };

  const handlePrint = () => {
    setMenuOpen(false);
    try {
      window.print();
      notify("success", "Opened print view for the current brief draft.");
    } catch {
      notify("error", "Print dialog could not be opened in this browser.");
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-2">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls="export-brief-menu"
        disabled={isExporting !== null}
        onClick={() => setMenuOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
      >
        <Download className="w-4 h-4 text-teal-700" aria-hidden="true" />
        <span>{isExporting ? "Exporting..." : "Export / Print"}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
      </button>

      {menuOpen && (
        <div
          id="export-brief-menu"
          role="menu"
          aria-label="Export brief formats"
          className="absolute right-0 top-full mt-1.5 z-30 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleExportPdf}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Export PDF (.pdf)</p>
              <p className="text-[11px] text-slate-600">Formatted brief &amp; evidence</p>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleExportMarkdown}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileCode2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Export Markdown (.md)</p>
              <p className="text-[11px] text-slate-600">Clean headings &amp; checklists</p>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleExportDocx}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Export Word (.docx)</p>
              <p className="text-[11px] text-slate-600">Editable document with tables</p>
            </div>
          </button>

          <div className="my-1 border-t border-slate-200" />

          <button
            type="button"
            role="menuitem"
            onClick={handlePrint}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Print brief</p>
              <p className="text-[11px] text-slate-600">Ink-friendly print layout</p>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
