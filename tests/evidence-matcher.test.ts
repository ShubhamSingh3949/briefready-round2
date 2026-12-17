import assert from "node:assert/strict";
import test from "node:test";
import {
  buildHighlightedSegments,
  findAllEvidenceMatches,
  matchEvidenceQuote,
  matchMultipleEvidencePassages,
} from "../lib/evidence-matcher";
import { processGeminiReview } from "../lib/review-processor";

test("exact match returns exact offsets and matchType 'exact'", () => {
  const source = "Deliver 4 core pages: Home, Services, About Us, and Contact.";
  const span = matchEvidenceQuote(
    source,
    "4 core pages: Home, Services, About Us, and Contact",
  );
  assert.equal(span.verified, true);
  assert.equal(span.matchType, "exact");
  assert.equal(span.start, 8);
  assert.equal(span.end, 59);
  assert.equal(
    source.slice(span.start!, span.end!),
    "4 core pages: Home, Services, About Us, and Contact",
  );
});

test("handles multiple spaces without altering original source", () => {
  const source = "Budget   cap:   $2,800   USD total.";
  const span = matchEvidenceQuote(source, "Budget cap: $2,800 USD total.");
  assert.equal(span.verified, true);
  assert.equal(span.matchType, "whitespace_normalized");
  assert.equal(
    source.slice(span.start!, span.end!),
    "Budget   cap:   $2,800   USD total.",
  );
});

test("handles newlines across wrapped lines", () => {
  const source = "Confirmed deliverables:\n1. Responsive landing page\nbuilt in Next.js.";
  const span = matchEvidenceQuote(
    source,
    "1. Responsive landing page built in Next.js.",
  );
  assert.equal(span.verified, true);
  assert.equal(span.matchType, "whitespace_normalized");
  assert.equal(
    source.slice(span.start!, span.end!),
    "1. Responsive landing page\nbuilt in Next.js.",
  );
});

test("handles tabs cleanly", () => {
  const source = "Timeline:\t\tLaunch on\tMay 21, 2027.";
  const span = matchEvidenceQuote(source, "Timeline: Launch on May 21, 2027.");
  assert.equal(span.verified, true);
  assert.equal(span.matchType, "whitespace_normalized");
  assert.equal(
    source.slice(span.start!, span.end!),
    "Timeline:\t\tLaunch on\tMay 21, 2027.",
  );
});

test("handles Windows CRLF and Unix LF line endings", () => {
  const crlfSource = "Phase 1:\r\nDesign review\r\nby Friday.";
  const lfQuote = "Phase 1:\nDesign review\nby Friday.";
  const span = matchEvidenceQuote(crlfSource, lfQuote);
  assert.equal(span.verified, true);
  assert.equal(
    crlfSource.slice(span.start!, span.end!),
    "Phase 1:\r\nDesign review\r\nby Friday.",
  );

  const lfSource = "Phase 1:\nDesign review\nby Friday.";
  const crlfQuote = "Phase 1:\r\nDesign review\r\nby Friday.";
  const span2 = matchEvidenceQuote(lfSource, crlfQuote);
  assert.equal(span2.verified, true);
  assert.equal(lfSource.slice(span2.start!, span2.end!), lfSource);
});

test("detects multiple occurrences deterministically", () => {
  const source = "Need mobile support for iOS and mobile   support for Android.";
  const matches = findAllEvidenceMatches(source, "mobile support");
  assert.equal(matches.length, 2);
  assert.equal(matches[0].matchedPassage, "mobile support");
  assert.equal(matches[1].matchedPassage, "mobile   support");
  assert.ok(matches[0].end <= matches[1].start);
});

test("supports multiple supporting passages per finding", () => {
  const source =
    "Client supplies logos by May 2.\nContractor builds UI.\nClient also supplies final photos by May 5.";
  const spans = matchMultipleEvidencePassages(
    source,
    ["Client supplies logos by May 2.", "Client also supplies final photos by May 5."],
    "finding-1",
  );
  assert.equal(spans.length, 2);
  assert.equal(spans[0].verified, true);
  assert.equal(spans[1].verified, true);
  assert.notEqual(spans[0].start, spans[1].start);
  assert.equal(
    source.slice(spans[0].start!, spans[0].end!),
    "Client supplies logos by May 2.",
  );
  assert.equal(
    source.slice(spans[1].start!, spans[1].end!),
    "Client also supplies final photos by May 5.",
  );
});

test("missing or empty evidence returns unverified span with null offsets", () => {
  const source = "We need a landing page.";
  const emptySpan = matchEvidenceQuote(source, "   ");
  assert.equal(emptySpan.verified, false);
  assert.equal(emptySpan.matchType, "unverified");
  assert.equal(emptySpan.start, null);
  assert.equal(emptySpan.end, null);

  const missingSpan = matchEvidenceQuote(source, "Fixed budget is $5,000");
  assert.equal(missingSpan.verified, false);
  assert.equal(missingSpan.matchedPassage, null);
});

test("rejects partial or paraphrased quotes (no fuzzy false positives)", () => {
  const source = "We need 4 main pages: Home, Services, About Us, and Contact.";
  const paraphrased = matchEvidenceQuote(
    source,
    "4 main pages: Home and Contact",
  );
  assert.equal(paraphrased.verified, false);

  const typoQuote = matchEvidenceQuote(
    source,
    "4 main pages: Home, Servces, About Us, and Contact",
  );
  assert.equal(typoQuote.verified, false);
});

test("handles Unicode text, emojis, and non-breaking spaces accurately", () => {
  const source =
    "Café\u00a0launch 🚀 for Montréal clients — résumé portal included.";
  const span = matchEvidenceQuote(
    source,
    "Café launch 🚀 for Montréal clients",
  );
  assert.equal(span.verified, true);
  assert.equal(
    source.slice(span.start!, span.end!),
    "Café\u00a0launch 🚀 for Montréal clients",
  );
});

test("handles regex special characters literally", () => {
  const source = "Price cap is $2,800 (USD) [fixed] + 10% buffer? Yes*!";
  const span = matchEvidenceQuote(
    source,
    "$2,800 (USD) [fixed] + 10% buffer? Yes*!",
  );
  assert.equal(span.verified, true);
  assert.equal(
    source.slice(span.start!, span.end!),
    "$2,800 (USD) [fixed] + 10% buffer? Yes*!",
  );
});

test("handles overlapping evidence spans cleanly in highlight segmentation", () => {
  const source = "Build a fast Next.js landing page with Mailchimp form.";
  const spanA = matchEvidenceQuote(
    source,
    "fast Next.js landing page",
    "span-a",
  );
  const spanB = matchEvidenceQuote(
    source,
    "Next.js landing page with Mailchimp form",
    "span-b",
  );

  const segments = buildHighlightedSegments(source, [spanA, spanB], "span-b");
  const reconstructed = segments.map((s) => s.text).join("");
  assert.equal(reconstructed, source);
  assert.ok(segments.some((s) => s.highlighted && s.spanIds.length === 2));
  assert.ok(segments.some((s) => s.active && s.text.includes("Next.js")));
});

test("processGeminiReview preserves multiple spans and distinguishes verified vs unverified secondary passages", () => {
  const source = "Client supplies logos.\nContractor handles deployment.";
  const res = processGeminiReview(
    source,
    {
      confirmedSummary: "Clear split of responsibilities.",
      findings: [
        {
          category: "responsibility",
          status: "confirmed",
          title: "Asset & deploy split",
          detail: "Client gives logos, contractor deploys.",
          quote: "Client supplies logos.",
          quotes: [
            "Client supplies logos.",
            "Contractor handles deployment.",
            "Client pays for hosting", // not in source
          ],
          vaguePhrase: "",
          clarificationNeeded: "",
        },
      ],
      questions: [],
    },
    "gemini-3.8-flash",
  );

  const f = res.findings[0];
  assert.equal(f.status, "confirmed");
  assert.equal(f.evidenceSpans.length, 3);
  assert.equal(f.evidenceSpans[0].verified, true);
  assert.equal(f.evidenceSpans[1].verified, true);
  assert.equal(f.evidenceSpans[2].verified, false);
  assert.ok(f.quoteVerificationNote);
  assert.equal(res.warnings.length, 1);
});
