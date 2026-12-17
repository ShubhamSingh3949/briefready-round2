import { buildBriefFromFindings, buildChecklistFromFindings } from "./brief-builder";
import {
  matchEvidenceQuote,
  matchMultipleEvidencePassages,
} from "./evidence-matcher";
import type { ClientQuestion, Finding, ReviewResult } from "./types";
import type { GeminiFinding, GeminiReviewOutput } from "./validation";

export type ProcessableReviewInput = Omit<GeminiReviewOutput, "findings"> & {
  findings: Array<Omit<GeminiFinding, "quotes"> & { quotes?: string[] }>;
};

/**
 * Verifies a candidate quote against the original request using deterministic
 * exact + whitespace-tolerant matching. Returns the matched source passage or null.
 */
export function matchExactQuote(
  originalRequest: string,
  candidate: string | null | undefined,
): string | null {
  const span = matchEvidenceQuote(originalRequest, candidate);
  return span.verified ? span.matchedPassage : null;
}

const PRIORITY_ORDER: Record<ClientQuestion["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function processGeminiReview(
  originalRequest: string,
  rawOutput: ProcessableReviewInput,
  modelUsed: string,
): ReviewResult {
  const normalizedRequest = originalRequest.replace(/\r\n/g, "\n");
  const warnings: string[] = [];
  let anyConfirmedDowngraded = false;

  const findings: Finding[] = rawOutput.findings.map((item, idx) => {
    const id = `finding-${idx + 1}`;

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
        evidenceSpans: [],
        vaguePhrase: null,
        clarificationNeeded: item.clarificationNeeded.trim() || item.detail,
      };
    }

    const candidates = [
      ...(item.quote ? [item.quote] : []),
      ...(item.quotes ?? []),
    ];
    const evidenceSpans = matchMultipleEvidencePassages(
      normalizedRequest,
      candidates,
      id,
    );
    const verifiedSpans = evidenceSpans.filter((s) => s.verified);
    const unverifiedSpans = evidenceSpans.filter((s) => !s.verified);
    const primaryPassage = verifiedSpans[0]?.matchedPassage ?? null;

    const vagueSpan = matchEvidenceQuote(normalizedRequest, item.vaguePhrase);
    const matchedVague = vagueSpan.verified ? vagueSpan.matchedPassage : null;

    if (item.status === "confirmed") {
      if (verifiedSpans.length > 0) {
        let partialNote: string | null = null;
        if (unverifiedSpans.length > 0) {
          partialNote = `${unverifiedSpans.length} secondary evidence passage(s) could not be matched to the source text and remain marked Unverified.`;
          warnings.push(
            `Finding "${item.title}" has ${unverifiedSpans.length} unverified secondary quote(s) marked for review.`,
          );
        }

        return {
          id,
          category: item.category,
          status: "confirmed",
          title: item.title,
          detail: item.detail,
          quote: primaryPassage,
          quoteVerified: true,
          quoteVerificationNote: partialNote,
          evidenceSpans,
          vaguePhrase: null,
          clarificationNeeded: null,
        };
      }

      // No supporting passage could be matched: do not present as confirmed evidence.
      anyConfirmedDowngraded = true;
      warnings.push(
        `"${item.title}" was downgraded from Confirmed to Unclear because the AI-cited quote did not match the original request.`,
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
          "AI quote could not be matched to the original request (including whitespace-tolerant checks); downgraded for manual review.",
        evidenceSpans,
        vaguePhrase: matchedVague,
        clarificationNeeded:
          item.clarificationNeeded.trim() ||
          "Verify this detail directly against the original request before confirming.",
      };
    }

    // item.status === "unclear"
    const hadUnverifiedQuote = unverifiedSpans.length > 0;
    if (hadUnverifiedQuote && verifiedSpans.length === 0) {
      warnings.push(
        `A quote for unclear item "${item.title}" could not be matched to the source request and was marked unverified.`,
      );
    }

    return {
      id,
      category: item.category,
      status: "unclear",
      title: item.title,
      detail: item.detail,
      quote: primaryPassage,
      quoteVerified: verifiedSpans.length > 0,
      quoteVerificationNote:
        verifiedSpans.length > 0
          ? unverifiedSpans.length > 0
            ? `${unverifiedSpans.length} secondary passage(s) could not be matched and are marked Unverified.`
            : null
          : hadUnverifiedQuote
            ? "AI quote did not match the original request and is marked Unverified."
            : "No supporting quote was verified; check the original request manually.",
      evidenceSpans,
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
