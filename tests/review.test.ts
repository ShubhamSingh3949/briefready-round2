import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBriefFromFindings,
  buildChecklistFromFindings,
  formatCompleteBriefText,
} from "../lib/brief-builder";
import { MAX_REQUEST_CHARS } from "../lib/constants";
import {
  MalformedModelOutputError,
  parseAndValidateModelJson,
} from "../lib/gemini";
import { matchExactQuote, processGeminiReview } from "../lib/review-processor";
import { ReviewRequestInputSchema } from "../lib/validation";

test("ReviewRequestInputSchema rejects empty and over-limit inputs and normalizes CRLF", () => {
  assert.equal(ReviewRequestInputSchema.safeParse({ requestText: "   \n " }).success, false);

  const tooLong = "a".repeat(MAX_REQUEST_CHARS + 1);
  assert.equal(ReviewRequestInputSchema.safeParse({ requestText: tooLong }).success, false);

  const valid = ReviewRequestInputSchema.safeParse({
    requestText: "Line 1\r\nLine 2",
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.requestText, "Line 1\nLine 2");
  }
});

test("parseAndValidateModelJson rejects malformed JSON and invalid schemas", () => {
  assert.throws(
    () => parseAndValidateModelJson("{not valid json"),
    MalformedModelOutputError,
  );

  assert.throws(
    () =>
      parseAndValidateModelJson(
        JSON.stringify({
          confirmedSummary: "ok",
          findings: [
            {
              category: "deliverable",
              status: "invented_status",
              title: "Site",
              detail: "Details",
              quote: "Site",
              vaguePhrase: "",
              clarificationNeeded: "",
            },
          ],
          questions: [],
        }),
      ),
    MalformedModelOutputError,
  );
});

test("matchExactQuote checks exact substrings", () => {
  const original = "We need 4 main pages: Home, Services, About Us, and Contact.";
  assert.equal(
    matchExactQuote(original, "4 main pages: Home, Services, About Us, and Contact"),
    "4 main pages: Home, Services, About Us, and Contact",
  );
  assert.equal(
    matchExactQuote(original, "  Home, Services  "),
    "Home, Services",
  );
  assert.equal(
    matchExactQuote(original, "4 pages: Home and Contact"),
    null,
  );
});

test("processGeminiReview downgrades unverified confirmed quotes and strips quotes from missing findings", () => {
  const originalRequest =
    "We need a modern website redesign ASAP with a Home page and Contact form.";

  const result = processGeminiReview(
    originalRequest,
    {
      confirmedSummary: "Website redesign with Home page and $5000 budget.",
      findings: [
        {
          category: "deliverable",
          status: "confirmed",
          title: "Home page and Contact form",
          detail: "Explicitly requested Home page and Contact form.",
          quote: "Home page and Contact form",
          vaguePhrase: "",
          clarificationNeeded: "",
        },
        {
          category: "budget",
          status: "confirmed",
          title: "Fixed $5000 budget",
          detail: "Budget is $5000.",
          quote: "Our budget is $5000", // Fabricated quote not in originalRequest
          vaguePhrase: "",
          clarificationNeeded: "",
        },
        {
          category: "date",
          status: "unclear",
          title: "Target timeline",
          detail: "Timeline is expressed vaguely.",
          quote: "ASAP",
          vaguePhrase: "ASAP",
          clarificationNeeded: "Confirm exact calendar launch date.",
        },
        {
          category: "responsibility",
          status: "missing",
          title: "Content ownership",
          detail: "Not stated who writes copy.",
          quote: "Client writes copy", // Should be stripped for missing
          vaguePhrase: "",
          clarificationNeeded: "Who provides text and images?",
        },
      ],
      questions: [
        {
          priority: "low",
          question: "Any brand guidelines?",
          reason: "Visual alignment.",
        },
        {
          priority: "high",
          question: "What is your target launch date?",
          reason: "ASAP is ambiguous.",
        },
      ],
    },
    "gemini-3.8-flash",
  );

  // Verified confirmed finding stays confirmed
  const deliverable = result.findings[0];
  assert.equal(deliverable.status, "confirmed");
  assert.equal(deliverable.quoteVerified, true);
  assert.equal(deliverable.quote, "Home page and Contact form");

  // Unverified confirmed finding is downgraded to unclear & excluded from Confirmed brief
  const fakeBudget = result.findings[1];
  assert.equal(fakeBudget.status, "unclear");
  assert.equal(fakeBudget.quote, null);
  assert.equal(fakeBudget.quoteVerified, false);
  assert.ok(fakeBudget.quoteVerificationNote);
  assert.equal(result.brief.constraintsAndBudget, "To be confirmed");
  assert.ok(!result.brief.overview.includes("$5000"));
  assert.ok(result.warnings.length >= 1);

  // Missing finding has quote stripped
  const missingResp = result.findings[3];
  assert.equal(missingResp.status, "missing");
  assert.equal(missingResp.quote, null);
  assert.equal(missingResp.quoteVerified, false);

  // Explicit checklist has ONLY confirmed deliverables
  assert.equal(result.checklist.length, 1);
  assert.equal(
    result.checklist[0].text,
    "Home page and Contact form — Explicitly requested Home page and Contact form.",
  );

  // Questions sorted by priority (high before low)
  assert.equal(result.questions[0].priority, "high");
  assert.equal(result.questions[1].priority, "low");

  // Unresolved items appear in toBeConfirmed
  assert.equal(result.brief.toBeConfirmed.length, 3);
  const fullText = formatCompleteBriefText(
    result.brief,
    result.checklist,
    result.questions,
  );
  assert.ok(fullText.includes("To be confirmed"));
});

test("buildBriefFromFindings and buildChecklistFromFindings keep unresolved items out of confirmed outputs", () => {
  const brief = buildBriefFromFindings([
    {
      id: "f1",
      category: "feature",
      status: "unclear",
      title: "Interactive estimator",
      detail: "Needs definition",
      quote: "something interactive",
      quoteVerified: true,
      quoteVerificationNote: null,
      evidenceSpans: [],
      vaguePhrase: "something interactive",
      clarificationNeeded: "Define inputs and outputs",
    },
  ]);

  assert.equal(brief.overview, "To be confirmed");
  assert.deepEqual(brief.deliverables, ["To be confirmed"]);
  assert.equal(brief.timeline, "To be confirmed");
  assert.equal(brief.constraintsAndBudget, "To be confirmed");
  assert.equal(brief.responsibilities, "To be confirmed");
  assert.equal(brief.toBeConfirmed.length, 1);

  const checklist = buildChecklistFromFindings([
    {
      id: "f1",
      category: "deliverable",
      status: "unclear",
      title: "Unconfirmed page",
      detail: "Maybe",
      quote: null,
      quoteVerified: false,
      quoteVerificationNote: null,
      evidenceSpans: [],
      vaguePhrase: null,
      clarificationNeeded: "Confirm",
    },
  ]);
  assert.equal(checklist.length, 0);
});
