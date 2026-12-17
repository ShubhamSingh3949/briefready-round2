import assert from "node:assert/strict";
import test from "node:test";
import { generateBriefDocxBlob } from "../lib/exporters/docx";
import { buildBriefMarkdown } from "../lib/exporters/markdown";
import { generateBriefPdfBytes } from "../lib/exporters/pdf";
import type { ReviewResult } from "../lib/types";

const SAMPLE_RESULT: ReviewResult = {
  modelUsed: "gemini-3.8-flash",
  analyzedAt: "2026-12-17T10:00:00.000Z",
  findings: [
    {
      id: "finding-1",
      category: "deliverable",
      status: "confirmed",
      title: "Landing page & contact form",
      detail: "Build responsive landing page\nwith email contact form.",
      quote: "landing page with email contact form",
      quoteVerified: true,
      quoteVerificationNote: null,
      evidenceSpans: [
        {
          id: "finding-1-span-1",
          quote: "landing page with email contact form",
          matchedPassage: "landing page with email contact form",
          start: 10,
          end: 46,
          verified: true,
          matchType: "exact",
          occurrenceCount: 1,
        },
      ],
      vaguePhrase: null,
      clarificationNeeded: null,
    },
    {
      id: "finding-2",
      category: "date",
      status: "unclear",
      title: "Launch timeline",
      detail: "Requested ASAP without a calendar date.",
      quote: "ASAP",
      quoteVerified: true,
      quoteVerificationNote: null,
      evidenceSpans: [
        {
          id: "finding-2-span-1",
          quote: "ASAP",
          matchedPassage: "ASAP",
          start: 55,
          end: 59,
          verified: true,
          matchType: "exact",
          occurrenceCount: 1,
        },
      ],
      vaguePhrase: "ASAP",
      clarificationNeeded: "Confirm target calendar launch date.",
    },
    {
      id: "finding-3",
      category: "budget",
      status: "missing",
      title: "Project budget",
      detail: "No budget range stated.",
      quote: null,
      quoteVerified: false,
      quoteVerificationNote: null,
      evidenceSpans: [],
      vaguePhrase: null,
      clarificationNeeded: "Confirm fixed budget or hourly cap.",
    },
  ],
  brief: {
    overview: "Responsive landing page with email contact form.",
    deliverables: ["Landing page & contact form — Build responsive landing page"],
    confirmedDetails: [],
    timeline: "To be confirmed",
    constraintsAndBudget: "To be confirmed",
    responsibilities: "To be confirmed",
    toBeConfirmed: [
      "To be confirmed (Date / Timeline): Launch timeline — Confirm target calendar launch date.",
      "To be confirmed (Budget): Project budget — Confirm fixed budget or hourly cap.",
    ],
  },
  checklist: [
    {
      id: "chk-1",
      text: "Landing page & contact form",
      checked: true,
      sourceFindingId: "finding-1",
    },
  ],
  questions: [
    {
      id: "q-1",
      priority: "high",
      question: "What calendar date do you need the site live?",
      reason: "ASAP is ambiguous.",
    },
  ],
  warnings: [],
};

const SOURCE_TEXT =
  "We need a landing page with email contact form shipped ASAP.";

test("buildBriefMarkdown formats headings, checklists, multiline text, and To be confirmed", () => {
  const md = buildBriefMarkdown(
    SAMPLE_RESULT,
    SOURCE_TEXT,
    new Date("2026-12-17T12:00:00Z"),
  );
  assert.ok(md.includes("# BriefReady — Project Brief Draft"));
  assert.ok(md.includes("## 1. Project Overview (Confirmed)"));
  assert.ok(md.includes("## 3. Unclear Requirements (To Be Confirmed)"));
  assert.ok(md.includes("## 4. Missing Information (To Be Confirmed)"));
  assert.ok(md.includes("- [x] Landing page & contact form"));
  assert.ok(md.includes("Chars 10–46"));
  assert.ok(md.includes("To be confirmed"));
  assert.ok(!md.includes("GEMINI_API_KEY"));
});

test("generateBriefPdfBytes outputs a valid non-empty PDF document", () => {
  const buf = generateBriefPdfBytes(
    SAMPLE_RESULT,
    SOURCE_TEXT,
    new Date("2026-12-17T12:00:00Z"),
  );
  const bytes = new Uint8Array(buf);
  assert.ok(bytes.byteLength > 1000);
  const header = Buffer.from(bytes.slice(0, 5)).toString("ascii");
  assert.equal(header, "%PDF-");
  const fullAscii = Buffer.from(bytes).toString("latin1");
  assert.ok(fullAscii.includes("BriefReady"));
});

test("generateBriefDocxBlob outputs a valid non-empty DOCX (ZIP PK) archive", async () => {
  const blob = await generateBriefDocxBlob(
    SAMPLE_RESULT,
    SOURCE_TEXT,
    new Date("2026-12-17T12:00:00Z"),
  );
  assert.ok(blob.size > 2000);
  const ab = await blob.arrayBuffer();
  const bytes = new Uint8Array(ab);
  // DOCX is a ZIP container starting with 'PK'
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
});
