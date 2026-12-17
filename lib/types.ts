export type FindingStatus = "confirmed" | "unclear" | "missing";

export type FindingCategory =
  | "deliverable"
  | "feature"
  | "date"
  | "constraint"
  | "budget"
  | "responsibility"
  | "other";

export type QuestionPriority = "high" | "medium" | "low";

export type EvidenceMatchType =
  | "exact"
  | "whitespace_normalized"
  | "unverified";

export interface EvidenceSpan {
  id: string;
  quote: string;
  matchedPassage: string | null;
  start: number | null;
  end: number | null;
  verified: boolean;
  matchType: EvidenceMatchType;
  occurrenceCount: number;
}

export interface Finding {
  id: string;
  category: FindingCategory;
  status: FindingStatus;
  title: string;
  detail: string;
  quote: string | null;
  quoteVerified: boolean;
  quoteVerificationNote: string | null;
  evidenceSpans: EvidenceSpan[];
  vaguePhrase: string | null;
  clarificationNeeded: string | null;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  sourceFindingId?: string;
}

export interface ClientQuestion {
  id: string;
  priority: QuestionPriority;
  question: string;
  reason: string;
}

export interface BriefSections {
  overview: string;
  deliverables: string[];
  confirmedDetails: string[];
  timeline: string;
  constraintsAndBudget: string;
  responsibilities: string;
  toBeConfirmed: string[];
}

export interface ReviewResult {
  modelUsed: string;
  analyzedAt: string;
  findings: Finding[];
  brief: BriefSections;
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  warnings: string[];
}

export type ReviewErrorCode =
  | "EMPTY_INPUT"
  | "INPUT_TOO_LONG"
  | "INVALID_REQUEST"
  | "MISSING_API_KEY"
  | "MALFORMED_MODEL_OUTPUT"
  | "TIMEOUT"
  | "UPSTREAM_ERROR";

export interface ReviewErrorResponse {
  errorCode: ReviewErrorCode;
  message: string;
  retryable: boolean;
}

export type ReviewStreamEvent =
  | {
      type: "progress";
      stage: "validated" | "connecting" | "receiving" | "fallback" | "verifying";
      message: string;
      model?: string;
      charsReceived?: number;
    }
  | {
      type: "result";
      data: ReviewResult;
    }
  | {
      type: "error";
      status: number;
      error: ReviewErrorResponse;
    };
