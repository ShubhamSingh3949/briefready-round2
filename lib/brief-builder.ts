import { CATEGORY_LABELS, PRIORITY_LABELS } from "./constants";
import type { BriefSections, ChecklistItem, ClientQuestion, Finding } from "./types";

function formatConfirmedItems(items: Finding[]): string {
  if (items.length === 0) {
    return "To be confirmed";
  }
  return items
    .map((item) =>
      item.detail && item.detail !== item.title
        ? `${item.title}: ${item.detail}`
        : item.title,
    )
    .join("\n");
}

export function buildBriefFromFindings(
  findings: Finding[],
  confirmedSummaryOverride?: string,
): BriefSections {
  const confirmed = findings.filter((f) => f.status === "confirmed");
  const unresolved = findings.filter((f) => f.status !== "confirmed");

  const deliverables = confirmed.filter((f) => f.category === "deliverable");
  const scopeFeatures = confirmed.filter(
    (f) => f.category === "feature" || f.category === "other",
  );
  const dates = confirmed.filter((f) => f.category === "date");
  const constraintsAndBudget = confirmed.filter(
    (f) => f.category === "constraint" || f.category === "budget",
  );
  const responsibilities = confirmed.filter(
    (f) => f.category === "responsibility",
  );

  let overview = "To be confirmed";
  if (confirmed.length > 0) {
    const cleanOverride = confirmedSummaryOverride?.trim();
    if (cleanOverride && cleanOverride.toLowerCase() !== "to be confirmed") {
      overview = cleanOverride;
    } else {
      overview = confirmed
        .slice(0, 4)
        .map((f) => `${f.title} (${CATEGORY_LABELS[f.category] ?? f.category})`)
        .join("; ");
    }
  }

  return {
    overview,
    deliverables:
      deliverables.length > 0
        ? deliverables.map((d) =>
            d.detail && d.detail !== d.title ? `${d.title} — ${d.detail}` : d.title,
          )
        : ["To be confirmed"],
    confirmedDetails:
      scopeFeatures.length > 0
        ? scopeFeatures.map((s) =>
            s.detail && s.detail !== s.title ? `${s.title} — ${s.detail}` : s.title,
          )
        : [],
    timeline: formatConfirmedItems(dates),
    constraintsAndBudget: formatConfirmedItems(constraintsAndBudget),
    responsibilities: formatConfirmedItems(responsibilities),
    toBeConfirmed: unresolved.map((item) => {
      const cat = CATEGORY_LABELS[item.category] ?? item.category;
      const note = item.clarificationNeeded?.trim() || item.detail;
      return `To be confirmed (${cat}): ${item.title} — ${note}`;
    }),
  };
}

export function buildChecklistFromFindings(findings: Finding[]): ChecklistItem[] {
  const explicitDeliverables = findings.filter(
    (f) => f.status === "confirmed" && f.category === "deliverable",
  );

  return explicitDeliverables.map((item, idx) => ({
    id: `chk-${idx + 1}-${item.id}`,
    text:
      item.detail && item.detail !== item.title
        ? `${item.title} — ${item.detail}`
        : item.title,
    checked: false,
    sourceFindingId: item.id,
  }));
}

export function formatBriefSectionText(
  title: string,
  content: string | string[],
): string {
  const body = Array.isArray(content)
    ? content.map((line) => `- ${line}`).join("\n")
    : content;
  return `${title}\n${body}`;
}

export function formatCompleteBriefText(
  brief: BriefSections,
  checklist: ChecklistItem[],
  questions: ClientQuestion[],
): string {
  const sections: string[] = [
    "PROJECT BRIEF DRAFT (Generated with BriefReady)",
    "=================================================",
    "",
    "1. CONFIRMED OVERVIEW",
    brief.overview || "To be confirmed",
    "",
    "2. CONFIRMED DELIVERABLES",
    ...(brief.deliverables.length > 0
      ? brief.deliverables.map((d) => `- ${d}`)
      : ["- To be confirmed"]),
  ];

  if (brief.confirmedDetails.length > 0) {
    sections.push(
      "",
      "3. CONFIRMED FEATURES & SCOPE NOTES",
      ...brief.confirmedDetails.map((d) => `- ${d}`),
    );
  }

  sections.push(
    "",
    "4. TIMELINE & DATES",
    brief.timeline || "To be confirmed",
    "",
    "5. CONSTRAINTS & BUDGET",
    brief.constraintsAndBudget || "To be confirmed",
    "",
    "6. RESPONSIBILITIES",
    brief.responsibilities || "To be confirmed",
    "",
    "7. UNRESOLVED / TO BE CONFIRMED",
    ...(brief.toBeConfirmed.length > 0
      ? brief.toBeConfirmed.map((item) => `- ${item}`)
      : ["- None"]),
    "",
    "8. DELIVERABLES CHECKLIST (EXPLICIT ONLY)",
    ...(checklist.length > 0
      ? checklist.map((c) => `- [${c.checked ? "x" : " "}] ${c.text}`)
      : ["- No explicit deliverables confirmed yet (To be confirmed)"]),
    "",
    "9. QUESTIONS FOR CLIENT",
    ...(questions.length > 0
      ? questions.map(
          (q, i) =>
            `${i + 1}. [${PRIORITY_LABELS[q.priority] ?? q.priority}] ${q.question}`,
        )
      : ["- None"]),
  );

  return sections.join("\n");
}

export function formatChecklistText(checklist: ChecklistItem[]): string {
  if (checklist.length === 0) {
    return "Deliverables Checklist\n- No explicit deliverables confirmed yet (To be confirmed)";
  }
  return [
    "Deliverables Checklist",
    ...checklist.map((c) => `- [${c.checked ? "x" : " "}] ${c.text}`),
  ].join("\n");
}

export function formatQuestionsText(questions: ClientQuestion[]): string {
  if (questions.length === 0) {
    return "Questions for Client\n- No open questions listed.";
  }
  return [
    "Questions for Client",
    ...questions.map(
      (q, idx) =>
        `${idx + 1}. [${PRIORITY_LABELS[q.priority] ?? q.priority}] ${q.question}`,
    ),
  ].join("\n");
}
