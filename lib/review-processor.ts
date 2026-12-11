import { buildBriefFromFindings, buildChecklistFromFindings } from "./brief-builder";
import type { ClientQuestion, Finding, ReviewResult } from "./types";
import type { GeminiReviewOutput } from "./validation";

/**
 * Verifies that a quote occurs verbatim as an exact substring of the original request.
 * Allows trimming leading/trailing whitespace only if the trimmed string itself is an exact substring.
 */
export function matchExactQuote(
  originalRequest: string,
  candidate: string | null | undefined,
): string | null {
  if (!candidate) return null;
  if (candidate.trim().length === 0) return null;

  if (originalRequest.includes(candidate)) {
    return candidate;
  }

  const trimmed = candidate.trim();
  if (trimmed.length > 0 && originalRequest.includes(trimmed)) {
    return trimmed;
  }

  return null;
}

const PRIORITY_ORDER: Record<ClientQuestion["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function processGeminiReview(
  originalRequest: string,
  rawOutput: GeminiReviewOutput,
  modelUsed: string,
): ReviewResult {
  const normalizedRequest = originalRequest.replace(/\r\n/g, "\n");
  const warnings: string[] = [];
  let anyConfirmedDowngraded = false;

  const findings: Finding[] = rawOutput.findings.map((item, idx) => {
    const id = `finding-${idx + 1}`;
    const matchedQuote = matchExactQuote(normalizedRequest, item.quote);
    const matchedVague = matchExactQuote(normalizedRequest, item.vaguePhrase);

    if (item.status === "missing") {
      return {
        id,
        category: item.category,
        status: "missing",
        title: item.title,
        detail: item.detail,
        quote: null,
        quoteVerified: false,
        quoteVerificationNote: null,
        vaguePhrase: null,
        clarificationNeeded:
          item.clarificationNeeded.trim() || item.detail,
      };
    }

    if (item.status === "confirmed") {
      if (matchedQuote) {
        return {
          id,
          category: item.category,
          status: "confirmed",
          title: item.title,
          detail: item.detail,
          quote: matchedQuote,
          quoteVerified: true,
          quoteVerificationNote: null,
          vaguePhrase: null,
          clarificationNeeded: null,
        };
      }

      // Quote could not be verified as an exact substring: do not present as confirmed evidence.
      anyConfirmedDowngraded = true;
      warnings.push(
        `"${item.title}" was downgraded from Confirmed to Unclear because the AI-cited quote did not match the original request verbatim.`,
      );

      return {
        id,
        category: item.category,
        status: "unclear",
        title: item.title,
        detail: item.detail,
        quote: null,
        quoteVerified: false,
        quoteVerificationNote:
          "AI quote could not be verified as an exact substring of the original request; downgraded for manual review.",
        vaguePhrase: matchedVague,
        clarificationNeeded:
          item.clarificationNeeded.trim() ||
          "Verify this detail directly against the original request before confirming.",
      };
    }

    // item.status === "unclear"
    const hadUnverifiedQuote = Boolean(item.quote.trim()) && !matchedQuote;
    if (hadUnverifiedQuote) {
      warnings.push(
        `A quote for unclear item "${item.title}" could not be verified verbatim and was omitted.`,
      );
    }

    return {
      id,
      category: item.category,
      status: "unclear",
      title: item.title,
      detail: item.detail,
      quote: matchedQuote,
      quoteVerified: Boolean(matchedQuote),
      quoteVerificationNote: matchedQuote
        ? null
        : hadUnverifiedQuote
          ? "AI quote did not match the original request verbatim and was omitted."
          : "No verbatim quote was verified; check the original request manually.",
      vaguePhrase: matchedVague,
      clarificationNeeded:
        item.clarificationNeeded.trim() ||
        "Clarify exact requirements and acceptance criteria with the client.",
    };
  });

  const questions: ClientQuestion[] = [...rawOutput.questions]
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority])
    .map((q, idx) => ({
      id: `question-${idx + 1}`,
      priority: q.priority,
      question: q.question,
      reason: q.reason,
    }));

  const safeSummary = anyConfirmedDowngraded
    ? undefined
    : rawOutput.confirmedSummary;

  const brief = buildBriefFromFindings(findings, safeSummary);
  const checklist = buildChecklistFromFindings(findings);

  return {
    modelUsed,
    analyzedAt: new Date().toISOString(),
    findings,
    brief,
    checklist,
    questions,
    warnings,
  };
}
