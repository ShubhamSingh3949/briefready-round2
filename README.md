# BriefReady

**Live Application:** https://briefready-orpin.vercel.app  
**Source Repository:** https://github.com/ShubhamSingh3949/briefready-round2

## 1. Project Overview

BriefReady helps freelancers and small teams turn one vague client request into an evidence-backed draft brief. Instead of letting an AI guess missing timelines, budgets, or deliverables, BriefReady separates **Confirmed** facts from **Unclear** statements and **Missing** decisions while keeping the complete original request visible beside the analysis. The user—never the AI—decides what is accurate and what to export or send to a client.

## 2. Problem Statement

Client requests sent via email, chat, or quick notes frequently mix concrete deliverables with vague wording (such as *"modern"*, *"fast"*, or *"ASAP"*) while omitting critical decisions like budgets, calendar dates, content ownership, and acceptance criteria. If a builder guesses those gaps—or trusts an unverified AI summary—misaligned expectations, scope creep, and rework follow before coding even begins.

## 3. Solution

BriefReady turns ambiguity into explicit decisions through four design guarantees:

1. **Side-by-side traceability:** The complete original request stays visible next to the findings and highlights verified source passages in place.
2. **Server-side evidence verification:** Every `Confirmed` and `Unclear` finding is checked deterministically on the server for exact or whitespace-normalized character spans (`start`–`end`). Unverified `Confirmed` items are automatically downgraded to `Unclear` and excluded from confirmed outputs; `Missing` items can never carry quotes.
3. **Safe incompleteness:** Draft briefs and deliverables checklists are built strictly from `Confirmed` details. Unresolved items remain visibly marked **To be confirmed**.
4. **Human-in-the-loop editing & export:** Users can edit finding text, statuses, brief sections, checklist items, and client questions, sync edits, copy any section, and export directly to PDF, Markdown, DOCX, or print.

## 4. Main Features

- **Account-free single-request workflow:** Paste up to `12,000` characters and select **Review** without creating an account.
- **Three fictional demo presets:** Input-only presets (*Vague redesign request*, *Clear deliverables & dates*, *Missing deadline, budget & owner*) populate the textarea without showing mocked AI output.
- **Structured extraction & distinct status indicators:** Extracts deliverables, features, dates, constraints, budgets, and responsibilities labeled **Confirmed**, **Unclear**, or **Missing** using text labels, icons, and color.
- **Span-based multi-passage evidence matching:** Supports exact and whitespace-tolerant matching (spaces, tabs, newlines, CRLF/LF), multiple supporting passages per finding, Prev/Next passage navigation, and character offset badges (`Chars start–end`).
- **Editable Confirmed-only outputs:** Editable Draft Brief (`To be confirmed` markers preserved), explicit-deliverables-only Checklist, and prioritized Client Questions (`High`, `Medium`, `Low`), with finding-to-brief sync, Copy buttons with visual confirmation, and **Clear draft**.
- **Multi-format export & print:** Client-side **PDF** (`.pdf`), **Markdown** (`.md`), **Word** (`.docx`), and ink-friendly **Print** layout reflecting the user's current edited draft.
- **Reliability, accessibility & privacy:** Prompt-injection delimiters, duplicate-submit locking, `120s` timeout handling, keyboard tablist navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `Escape` dismissal, skip-to-content link, zero-DB session-only memory, and explicit Google Gemini privacy disclosure.

## 5. Screenshots

| Home & Input Workspace | Findings & Span-Based Evidence Highlighting |
| --- | --- |
| ![BriefReady Home](docs/screenshots/01-home.png) | ![Findings and Evidence Highlighting](docs/screenshots/02-findings-evidence.png) |

| Draft Brief & Export Menu | Mobile Responsive View (390px) |
| --- | --- |
| ![Draft Brief and Export Menu](docs/screenshots/03-draft-brief-export.png) | ![Mobile Responsive View](docs/screenshots/04-mobile.png) |

## 6. Technology Stack

- **Framework & Language:** Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript `^5`
- **Styling & Icons:** Tailwind CSS `4.3.3`, `lucide-react` `1.89.0`
- **AI & Schema Validation:** `@google/genai` `3.9.0` (`gemini-3.8-flash` primary via `GEMINI_MODEL`, tested fallback `gemini-3.1-flash-lite` via `GEMINI_FALLBACK_MODEL`), Zod `4.6.7`
- **Client-Side Export:** `jspdf` (`.pdf`), `docx` (`.docx`), native UTF-8 Markdown (`.md`), `@media print`
- **Testing & Accessibility:** `tsx` (`node:test`), `@playwright/test`, `@axe-core/playwright`
- **Hosting:** Vercel Hobby tier (Node.js serverless route handler)

## 7. System Architecture

```text
Browser UI (React / Session Memory Only)
  ├── Input + Demo Presets + Privacy Disclosure
  ├── OriginalRequestPane (Span Highlighting + Passage Navigation)
  ├── Editable Panels (Findings / Brief / Checklist / Questions)
  └── Client Exporters (PDF via jsPDF, Markdown, DOCX via docx, Print CSS)
        │
        ▼  POST /api/review  (12,000 char cap, no request-body logging)
Next.js App Router Route Handler (app/api/review/route.ts)
  ├── Zod Input Validation (lib/validation.ts)
  ├── Server-only GEMINI_API_KEY + GEMINI_MODEL (lib/gemini.ts)
  ├── Google Gemini API (@google/genai structured JSON responseSchema)
  ├── Zod Output Validation (GeminiReviewOutputSchema)
  ├── Deterministic Span Matcher (lib/evidence-matcher.ts)
  └── Review Processor & Confirmed-Only Synthesis (lib/review-processor.ts, lib/brief-builder.ts)
```

## 8. Application Workflow

1. **Paste Request:** Paste a client message (or load a fictional demo preset) and review the privacy notice.
2. **Review:** `POST /api/review` validates the request, sends it to Google Gemini strictly as untrusted data, validates the JSON schema, and runs span-based quote verification.
3. **Verify Evidence:** Inspect `Confirmed`, `Unclear`, and `Missing` findings beside the original request; click **Locate in request** / **Locate passage** to jump to highlighted spans and step through multiple passages.
4. **Edit Brief:** Adjust finding statuses/wording and **Sync brief & checklist**, edit brief sections, check deliverables, and refine client questions.
5. **Export:** Copy individual sections or the complete brief, or export the current edited draft as **PDF**, **Markdown**, **DOCX**, or **Print**.

## 9. Evidence Verification Mechanism

Implemented in [`lib/evidence-matcher.ts`](lib/evidence-matcher.ts) and [`lib/review-processor.ts`](lib/review-processor.ts):

- **Preserves original text:** Never alters the original request string.
- **Strict whitespace-tolerant index mapping:** `buildCollapsedIndex()` collapses whitespace runs (spaces, `\t`, `\r`, `\n`, `\u00a0`) while mapping every collapsed character back to its exact UTF-16 offset in the untouched source text.
- **Exact vs. whitespace-normalized classification:** Reports `start`, `end`, `matchedPassage`, `matchType` (`"exact"` | `"whitespace_normalized"` | `"unverified"`), and `occurrenceCount`.
- **No fuzzy guessing:** Partial quotes, paraphrases, and typos do not match. Unverified `Confirmed` items are downgraded to `Unclear` with a manual-review notice; `Missing` items always have `evidenceSpans: []` and `quote: null`.
- **Multi-passage support & overlap safety:** Findings can verify multiple supporting passages (`quotes[]`), and `buildHighlightedSegments()` splits overlapping/adjacent spans deterministically without duplicating characters.

## 10. Export Functionality

Implemented in [`lib/exporters/`](lib/exporters/shared.ts), [`components/ExportControls.tsx`](components/ExportControls.tsx), and [`components/PrintableBrief.tsx`](components/PrintableBrief.tsx):

- **PDF (`lib/exporters/pdf.ts`):** Branded `jspdf` A4 layout with margins, headings, wrapped text, page breaks, and `Page X of Y` footers.
- **Markdown (`lib/exporters/markdown.ts`):** Clean headings, indented multiline bullets, `- [x]`/`- [ ]` checklists, and verified evidence quotes with character offsets.
- **DOCX (`lib/exporters/docx.ts`):** Structured Microsoft Word document using `docx` with heading hierarchy, summary table, lists, and page numbers.
- **Print (`components/PrintableBrief.tsx` + `app/globals.css`):** `@media print` hides interactive controls and prints an ink-friendly layout of the current edited draft and original request.

All exports read from the current edited React state, keep unresolved items marked **To be confirmed**, and never include API keys or internal server state.

## 11. Privacy and Security

- **Server-only API key:** `GEMINI_API_KEY` is read strictly on the server and never exposed to browser bundles or `NEXT_PUBLIC_` variables.
- **External processing disclosure:** The UI states clearly before submission that pasted text is sent to **Google Gemini** for analysis and warns users not to paste confidential, regulated, or sensitive client data. BriefReady does not promise Google's provider-side retention behavior.
- **Stateless & no logging:** No user accounts, no database, no `localStorage`/`sessionStorage` persistence, `Cache-Control: no-store` on `/api/review`, and no server-side logging of pasted request bodies.
- **Prompt-injection protection:** System instructions and explicit request delimiters treat pasted text strictly as untrusted data.

## 12. Installation & Environment Configuration

```bash
git clone https://github.com/ShubhamSingh3949/briefready-round2.git
cd briefready-round2
npm install
cp .env.example .env.local
```

Edit `.env.local` (gitignored via `.gitignore`; never commit secrets):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
```

- `GEMINI_API_KEY` *(required)*: Google Gemini API key used only by `app/api/review/route.ts`.
- `GEMINI_MODEL` *(optional)*: Primary model; defaults to `gemini-3.8-flash`.
- `GEMINI_FALLBACK_MODEL` *(optional)*: Tested fast fallback (`gemini-3.1-flash-lite` by default) used only if the primary model hits quota (`429`), high demand (`503`), or exceeds its `22s` latency budget. Set to `none` to disable fallback.

## 13. Local Development & Production Build

```bash
# Development server
npm run dev

# Production build and server
npm run build
npm run start
```

Open `http://localhost:3000`.

## 14. Testing & Playwright Setup

```bash
# Unit, evidence-matcher, exporter, and API validation tests
npm test

# TypeScript and ESLint checks
npm run typecheck
npm run lint

# Install Playwright Chromium (first time only, if not already cached)
npx playwright install chromium

# Run end-to-end Playwright + axe-core accessibility + responsive tests
npm run test:e2e
```

`playwright.config.ts` resolves cached Playwright Chromium (or system Google Chrome if needed) and runs [`tests/e2e/briefready.spec.ts`](tests/e2e/briefready.spec.ts) against `npm run start`.

## 15. Deployment Instructions (Vercel Free / Hobby Tier)

1. Push the clean repository to GitHub (confirm `.env.local` is ignored).
2. Import the repository into Vercel (free Hobby tier).
3. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-3.8-flash`) in Vercel **Project Settings → Environment Variables** as encrypted secrets for Production, Preview, and Development.
4. Deploy (`npx vercel deploy --prod`) and test the public URL in an incognito window without signing in.

## 16. Known Limitations

- **Strict character-sequence matching:** While whitespace runs (`spaces`, `\t`, `\r`, `\n`) are normalized, paraphrased wording or punctuation edits in a quote will not match and will flag the finding for manual review.
- **Session-only browser state:** Refreshing or closing the browser tab clears the current draft.
- **Model latency & fallback:** Structured extraction uses `ThinkingLevel.LOW`, compact schemas, and real NDJSON progress streaming (`application/x-ndjson`) with a `22s` primary attempt budget on `gemini-3.8-flash` and automatic fallback to `gemini-3.1-flash-lite` (~3.5–5.5s end-to-end when primary quota/latency limits hit). Client requests enforce a `65s` guard with preserved text and one-click retry.

## 17. Future Roadmap

- **Phase 1 – Current Product:** Evidence-backed brief generation, `Confirmed`/`Unclear`/`Missing` classification, span-based verification, editable outputs, and PDF/Markdown/DOCX/print export.
- **Phase 2 – Workflow Improvements:** Optional project history, reusable brief templates, richer document import, and export layout customization.
- **Phase 3 – Advanced Features:** Optional freelancer workspace, client collaboration, multi-project management, and version comparison.
- **Phase 4 – Integrations:** Email integrations, project management integrations, and additional document workflows.

## 18. Live Project

- **Deployed App:** https://briefready-orpin.vercel.app
- **GitHub Repository:** https://github.com/ShubhamSingh3949/briefready-round2
