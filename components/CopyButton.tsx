"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

interface CopyButtonProps {
  getText: () => string;
  label?: string;
  copiedLabel?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  className?: string;
}

async function writeToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

export function CopyButton({
  getText,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "secondary",
  size = "sm",
  className = "",
}: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const handleCopy = async () => {
    const ok = await writeToClipboard(getText());
    setStatus(ok ? "copied" : "failed");
  };

  const baseStyles =
    "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

  const sizeStyles =
    size === "md" ? "px-3.5 py-2 text-sm" : "px-2.5 py-1.5 text-xs";

  const variantStyles =
    status === "copied"
      ? "border border-emerald-300 bg-emerald-50 text-emerald-900"
      : variant === "primary"
        ? "bg-teal-700 text-white hover:bg-teal-800 border border-teal-700"
        : variant === "ghost"
          ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900";

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`}
      aria-live="polite"
    >
      {status === "copied" ? (
        <>
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{copiedLabel}</span>
        </>
      ) : status === "failed" ? (
        <span>Copy failed</span>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
