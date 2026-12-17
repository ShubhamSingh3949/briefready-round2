import type { ReviewResult } from "../types";
import {
  buildExportData,
  formatFindingMeta,
  formatPriorityLabel,
} from "./shared";

function indentMultiline(text: string, indent = "  "): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line, idx) => (idx === 0 ? line : `${indent}${line}`))
    .join("\n");
}

function escapeBlockquote(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
}

export function buildBriefMarkdown(
  result: ReviewResult,
  originalRequest: string,
  now: Date = new Date(),
): string {
  const data = buildExportData(result, originalRequest, now);
  const lines: string[] = [
    `# ${data.title}`,
    "",
    `- **Generated:** ${data.generatedDate}`,
    `- **Summary Counts:** ${data.confirmedFindings.length} Confirmed, ${data.unclearFindings.length} Unclear, ${data.missingFindings.length} Missing`,
    "- **Verification Note:** Unresolved items remain marked **To be confirmed**. Review before sending to a client.",
    "",
    "## 1. Project Overview (Confirmed)",
    "",
    data.overview,
    "",
    "## 2. Confirmed Requirements",
    "",
    "### Deliverables",
    ...data.deliverables.map((d) => `- ${indentMultiline(d)}`),
    "",
  ];

  if (data.confirmedDetails.length > 0) {
    lines.push(
      "### Features & Scope Notes",
      ...data.confirmedDetails.map((d) => `- ${indentMultiline(d)}`),
      "",
    );
  }

  lines.push(
    "### Timeline & Dates",
    data.timeline,
    "",
    "### Constraints & Budget",
    data.constraintsAndBudget,
    "",
    "### Responsibilities",
    data.responsibilities,
    "",
    "## 3. Unclear Requirements (To Be Confirmed)",
    "",
  );

  if (data.unclearFindings.length === 0) {
    lines.push("- None flagged.");
  } else {
    for (const item of data.unclearFindings) {
      lines.push(
        `- **${item.title}** (${formatFindingMeta(item)}) — *To be confirmed*`,
        `  - Detail: ${indentMultiline(item.detail, "    ")}`,
        `  - Decision needed: ${indentMultiline(item.clarificationNeeded || "Clarify with client.", "    ")}`,
      );
      if (item.vaguePhrase) {
        lines.push(`  - Flagged wording: \`${item.vaguePhrase.replace(/`/g, "\\`")}\``);
      }
    }
  }

  lines.push("", "## 4. Missing Information (To Be Confirmed)", "");
  if (data.missingFindings.length === 0) {
    lines.push("- None flagged.");
  } else {
    for (const item of data.missingFindings) {
      lines.push(
        `- **${item.title}** (${formatFindingMeta(item)}) — *To be confirmed*`,
        `  - Decision needed: ${indentMultiline(item.clarificationNeeded || item.detail, "    ")}`,
      );
    }
  }

  if (data.toBeConfirmed.length > 0) {
    lines.push(
      "",
      "### Draft Brief Open Items",
      ...data.toBeConfirmed.map((t) => `- ${indentMultiline(t)}`),
    );
  }

  lines.push("", "## 5. Deliverables Checklist (Confirmed Only)", "");
  if (data.checklist.length === 0) {
    lines.push("- [ ] To be confirmed (no explicit deliverables confirmed yet)");
  } else {
    for (const item of data.checklist) {
      lines.push(`- [${item.checked ? "x" : " "}] ${indentMultiline(item.text)}`);
    }
  }

  lines.push("", "## 6. Client Clarification Questions", "");
  if (data.questions.length === 0) {
    lines.push("- No open questions listed.");
  } else {
    data.questions.forEach((q, idx) => {
      lines.push(
        `${idx + 1}. **[${formatPriorityLabel(q.priority)}]** ${indentMultiline(q.question || "To be completed", "   ")}`,
      );
      if (q.reason) {
        lines.push(`   - *Reason:* ${indentMultiline(q.reason, "     ")}`);
      }
    });
  }

  lines.push("", "## 7. Verified Evidence References", "");
  if (data.evidenceRefs.length === 0) {
    lines.push("- No verified source quotes attached.");
  } else {
    for (const ref of data.evidenceRefs) {
      lines.push(`### ${ref.findingTitle} (${ref.status.toUpperCase()})`);
      for (const span of ref.spans) {
        const range =
          span.start !== null && span.end !== null
            ? `Chars ${span.start}–${span.end}`
            : "Verified";
        const mode =
          span.matchType === "exact" ? "Exact" : "Whitespace-normalized";
        lines.push(`- **${range}** (${mode}):`, escapeBlockquote(span.matchedPassage ?? span.quote));
      }
      lines.push("");
    }
  }

  return lines.join("\n").trimEnd() + "\n";
}
