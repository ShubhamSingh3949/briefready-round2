# BriefReady

**Live Application:** https://briefready-orpin.vercel.app  
**Source Repository:** https://github.com/ShubhamSingh3949/briefready-round2  

BriefReady turns vague client requests into evidence-backed draft briefs for freelancers and small teams. It separates **Confirmed** facts from **Unclear** statements and **Missing** decisions while keeping the complete original request visible beside the analysis.

---

## 1. Problem Statement

Freelancers and small studios routinely receive client requests via email, Slack, or quick notes that mix specific deliverables with ambiguous phrases (such as *"modern"*, *"fast"*, or *"ASAP"*) while omitting critical decisions like budget caps, calendar deadlines, asset ownership, and acceptance criteria. Guessing missing details—or trusting unverified AI prose—leads directly to scope creep, misaligned expectations, and unpaid rework.

## 2. Proposed Solution

BriefReady enforces four product guarantees:

1. **Side-by-side source visibility:** The untouched client message stays visible beside every extracted finding, brief section, checklist item, and question.
2. **Deterministic server-side evidence verification:** Every `Confirmed` and `Unclear` finding is checked on the server for exact or whitespace-normalized character spans (`start`–`end`) in the original text. Any `Confirmed` item without a verified span is downgraded to `Unclear` for human review; `Missing` items never carry invented quotes.
3. **Safe incompleteness:** Draft briefs and deliverables checklists are synthesized strictly from `Confirmed` findings. Unresolved timelines, budgets, or owners remain marked **To be confirmed**.
4. **Human-in-the-loop editing & export:** Users—not the AI—control what gets approved and shared. Findings, brief sections, checklist items, and client questions are editable in place and export directly to PDF, Markdown, DOCX, or print.

---

## 3. Complete Feature List

- **Account-free single-request workflow:** Paste up to `12,000` characters and select **Review** without signing up or logging in.
- **Three fictional demo presets:** Input-only buttons (*Vague redesign request*, *Clear deliverables & dates*, *Missing deadline, budget & owner*) populate the textarea without showing mocked AI output.
- **Six-category extraction & explicit status labeling:** Extracts deliverables, features, dates, constraints, budgets, and responsibilities as **Confirmed**, **Unclear**, or **Missing** using text labels, icons, and accessible color contrast.
- **Span-based multi-passage evidence matching:** Verifies single or multiple supporting quotes per finding across spaces, tabs, newlines, and CRLF/LF line endings, displaying `Chars start–end` offsets and `Prev` / `Next` passage navigation inside the original request pane.
- **Editable Confirmed-only outputs:** Edit finding status/category/title/detail/notes, click **Sync brief & checklist**, edit every section of the Draft Brief (preserving *To be confirmed*), manage explicit-deliverables Checklist items, refine prioritized Client Questions (`High`, `Medium`, `Low`), copy any section or the complete brief with visual confirmation, or select **Clear draft**.
- **Multi-format client-side export & print:** Download the user's current edited state as **PDF** (`.pdf`), **Markdown** (`.md`), **Microsoft Word** (`.docx`), or print via an ink-friendly `@media print` stylesheet.
- **Reliability, prompt-injection defense & accessibility:** Delimited untrusted input handling, NDJSON progress streaming (`application/x-ndjson`), tested primary/fallback Gemini execution, duplicate-submit locking, full HTTP/network error recovery without clearing user input, WAI-ARIA keyboard navigation, skip-to-content link, live announcements, explicit Google Gemini disclosure, and stateless session-only browser memory.

---

## 4. Three Completed Round 2 → Round 3 Improvements

1. **Advanced Span-Based Evidence Matching (`lib/evidence-matcher.ts`, `lib/review-processor.ts`, `components/OriginalRequestPane.tsx`, `components/FindingsPanel.tsx`):** Replaced single-quote literal substring checks with a deterministic whitespace-tolerant index mapper (`buildCollapsedIndex`) tracking exact UTF-16 `start`/`end` offsets, `matchType` (`exact`, `whitespace_normalized`, `unverified`), multiple passages per finding (`quotes[]`), non-overlapping highlight segmentation (`buildHighlightedSegments`), and `Prev` / `Next` passage controls.
2. **Professional Multi-Format Export System (`lib/exporters/`, `components/ExportControls.tsx`, `components/PrintableBrief.tsx`, `app/globals.css`):** Added client-side **PDF** (`jspdf`), **Markdown** (`.md`), and **DOCX** (`docx`) exporters plus a clean `@media print` sheet—all reading the user's live edited state, preserving *To be confirmed* markers, and announcing export outcomes cleanly.
3. **Reliability, Keyboard & Screen-Reader Accessibility (`tests/e2e/briefready.spec.ts`, `components/BriefReadyApp.tsx`, `app/api/review/route.ts`, `lib/gemini.ts`):** Added Playwright E2E + `@axe-core/playwright` audit coverage across 5 viewports (`1440px` to `360px`), duplicate-submit ref locking, WAI-ARIA tablist arrow keys, `Escape` dismissal, skip-to-content link, NDJSON streaming progress, and resilient error/timeout recovery.

---

## 5. Screenshots of the Deployed Application

All screenshots below were captured from the live deployment (`https://briefready-orpin.vercel.app`) during the final production audit:

| 1. Homepage & Privacy Disclosure | 2. Demo Preset Selection (Input-Only) | 3. Streaming Review Loading State |
| --- | --- | --- |
| ![Homepage](docs/screenshots/01-homepage.png) | ![Demo Preset](docs/screenshots/02-demo-preset.png) | ![Loading State](docs/screenshots/03-loading-state.png) |

| 4. Side-by-Side Analysis Results | 5. Span-Based Evidence Highlighting | 6. Editable Brief, Checklist & Questions |
| --- | --- | --- |
| ![Analysis Results](docs/screenshots/04-analysis-results.png) | ![Evidence Highlighting](docs/screenshots/05-evidence-highlighting.png) | ![Editable Outputs](docs/screenshots/06-editable-outputs.png) |

| 7. Export Menu & PDF Download | 8. Markdown & DOCX Export Flow | 9. Mobile Responsive Layout (390px) |
| --- | --- | --- |
| ![PDF Export](docs/screenshots/07-export-menu-pdf.png) | ![Markdown & DOCX Export](docs/screenshots/08-export-md-docx.png) | ![Mobile Layout](docs/screenshots/09-mobile-layout.png) |

---

## 6. Technology Stack

- **Framework & Language:** Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript `^5`
- **Styling & Icons:** Tailwind CSS `4.3.3`, `lucide-react` `^1.89.0`
- **AI & Schema Validation:** `@google/genai` `^3.9.0` (`gemini-3.8-flash` primary via `GEMINI_MODEL`, tested fallback `gemini-3.1-flash-lite` via `GEMINI_FALLBACK_MODEL`), Zod `^4.6.7`
- **Document Export:** `jspdf` `^4.2.1` (`.pdf`), `docx` `^9.17.0` (`.docx`), native UTF-8 Markdown (`.md`), `@media print`
- **Testing & Accessibility:** `tsx` (`node:test`), `@playwright/test` `^1.66.0`, `@axe-core/playwright` `^4.14.1`
- **Hosting:** Vercel Hobby tier (Next.js App Router Route Handler)

---

## 7. System Architecture & Timeout Design

```text
Browser UI (React / Session Memory Only, CLIENT_TIMEOUT_MS = 65s AbortController)
  ├── Input, Demo Presets & Google Gemini Privacy Disclosure
  ├── OriginalRequestPane (Multi-Passage Span Highlighting + Offsets)
  ├── Editable Findings, Draft Brief, Checklist & Questions Panels
  └── Client Exporters (PDF via jsPDF, Markdown, DOCX via docx, @media print)
        │
        ▼  POST /api/review  (12,000 char limit, Accept: application/x-ndjson, no body logging)
Next.js Route Handler (app/api/review/route.ts)
  ├── Zod Input Validation (lib/validation.ts)
  ├── Server-Only GEMINI_API_KEY + Model Attempt Budgets (lib/gemini.ts):
  │     ├── Primary:  gemini-3.8-flash (ThinkingLevel.LOW, PRIMARY_ATTEMPT_TIMEOUT_MS = 22s)
  │     └── Fallback: gemini-3.1-flash-lite (triggered only on 429/503/timeout, FALLBACK_ATTEMPT_TIMEOUT_MS = 28s)
  ├── Zod JSON Schema Output Validation (GeminiReviewOutputSchema)
  ├── Deterministic Span Verifier (lib/evidence-matcher.ts)
  └── Confirmed-Only Brief & Checklist Synthesis (lib/review-processor.ts, lib/brief-builder.ts)
```

### Timeout & Execution Layers Explained

BriefReady coordinates four distinct timeout boundaries so production reviews never hang indefinitely or get cut off prematurely:

| Boundary | Value | Where Configured | Role |
| --- | --- | --- | --- |
| Primary model attempt timeout | `22s` (`22_000 ms`) | `lib/constants.ts` (`PRIMARY_ATTEMPT_TIMEOUT_MS`) | Caps waiting on primary `gemini-3.8-flash`; on timeout, `429`, or `503`, immediately switches to the fallback model. |
| Fallback model attempt timeout | `28s` (`28_000 ms`) | `lib/constants.ts` (`FALLBACK_ATTEMPT_TIMEOUT_MS`) | Bounds execution of tested fallback `gemini-3.1-flash-lite` before surfacing a structured `504` timeout error. |
| Client request timeout guard | `65s` (`65_000 ms`) | `components/BriefReadyApp.tsx` (`CLIENT_TIMEOUT_MS`) | Browser `AbortController` covering the full `/api/review` HTTP/NDJSON round-trip—sized cleanly above the combined `22s + 28s = 50s` server attempt budget plus network overhead. |
| Vercel Hobby function ceiling | `300s` (platform default) | Vercel Fluid Compute (Node.js Route Handler) | Provides ample headroom above the server's `50s` worst-case combined attempt budget while streaming real NDJSON progress events immediately. |

---

## 8. Evidence Verification Mechanism

Implemented in [`lib/evidence-matcher.ts`](lib/evidence-matcher.ts) and [`lib/review-processor.ts`](lib/review-processor.ts):

1. **Untouched source preservation:** The pasted request string is never mutated.
2. **Collapsed-whitespace mapping:** `buildCollapsedIndex()` normalizes whitespace runs (`spaces`, `\t`, `\r`, `\n`, `\u00a0`) into a searchable stream while keeping an exact map back to original UTF-16 character offsets.
3. **Deterministic verification & classification:** Reports `start`, `end`, `matchedPassage`, `matchType` (`"exact"`, `"whitespace_normalized"`, or `"unverified"`), and `occurrenceCount`.
4. **Strict non-fuzzy safety:** Paraphrases, partial clips, and misspelled quotes fail verification. Any `Confirmed` item whose evidence fails verification is downgraded to `Unclear` for manual review; `Missing` items always have `quote: null` and `evidenceSpans: []`.
5. **Multi-passage & overlap handling:** `matchMultipleEvidencePassages()` verifies multiple supporting quotes per finding, and `buildHighlightedSegments()` splits overlapping or adjacent spans cleanly for `<mark>` rendering.

---

## 9. Export Functionality

Implemented in [`lib/exporters/shared.ts`](lib/exporters/shared.ts), [`lib/exporters/pdf.ts`](lib/exporters/pdf.ts), [`lib/exporters/markdown.ts`](lib/exporters/markdown.ts), [`lib/exporters/docx.ts`](lib/exporters/docx.ts), [`components/ExportControls.tsx`](components/ExportControls.tsx), and [`components/PrintableBrief.tsx`](components/PrintableBrief.tsx):

- **PDF (`.pdf`):** Multi-page A4 document generated via `jspdf` containing BriefReady header branding, generated date, status summary counts, Confirmed/Unclear/Missing findings, deliverables checklist, prioritized client questions, verified evidence references (`Chars start–end`), clean line wrapping, and `Page X of Y` footers.
- **Markdown (`.md`):** UTF-8 Markdown with hierarchical headings, multiline-safe bullets, `- [x]` / `- [ ]` task lists, and evidence blockquotes.
- **DOCX (`.docx`):** Editable Word OOXML document generated via `docx` with styled headings, summary overview table, lists, and page-numbered footers.
- **Print (`@media print`):** Hides tabs, controls, and interactive buttons, applies ink-light styling, avoids mid-section breaks, and prints the edited brief alongside the original client request.

All exports serialize strictly from the current React state, preserve **To be confirmed** labels, and never contain API keys or server internals.

---

## 10. Privacy and Security

- **Server-only API credentials:** `GEMINI_API_KEY` is read strictly on the server inside `lib/gemini.ts` and `app/api/review/route.ts`. No `NEXT_PUBLIC_` API key variable exists.
- **Transparent AI disclosure:** Before submission, the UI explicitly informs users that pasted request text is sent to **Google Gemini** for structured analysis and advises against pasting confidential, regulated, or sensitive client data.
- **Stateless session-only design:** No accounts, no database, no `localStorage` or `sessionStorage` draft persistence, `Cache-Control: no-store` on `/api/review`, and zero server-side logging of pasted request bodies.
- **Prompt-injection & validation defenses:** Explicit `<client_request>` boundaries and system rules treat client text strictly as untrusted data; Zod validates both incoming payloads (`ReviewRequestInputSchema`) and Gemini outputs (`GeminiReviewOutputSchema`).

---

## 11. Installation & Environment Configuration

```bash
git clone https://github.com/ShubhamSingh3949/briefready-round2.git
cd briefready-round2
npm install
cp .env.example .env.local
```

Configure `.env.local` (gitignored via `.gitignore`; never commit secrets):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
```

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | — | Server-only Google Gemini API key. |
| `GEMINI_MODEL` | No | `gemini-3.8-flash` | Primary Gemini model used for structured brief extraction. |
| `GEMINI_FALLBACK_MODEL` | No | `gemini-3.1-flash-lite` | Tested fallback model triggered only if primary hits `429`, `503`, or exceeds `22s`. Set to `none` to disable. |

---

## 12. Local Development & Production Build

```bash
# Start local development server
npm run dev

# Build and serve production bundle locally
npm run build
npm run start
```

Open `http://localhost:3000`.

---

## 13. Testing & Playwright Setup

```bash
# Unit, evidence-matcher, exporter, and API route handler tests
npm test

# TypeScript typecheck and ESLint check
npm run typecheck
npm run lint

# Install Chromium for Playwright (first-time setup if not already cached)
npx playwright install chromium

# Run end-to-end UI, export, error-handling, responsive, and axe-core checks
npm run test:e2e
```

`playwright.config.ts` resolves cached Playwright Chromium (or system Chrome/Edge on Windows if available) and runs [`tests/e2e/briefready.spec.ts`](tests/e2e/briefready.spec.ts) against `npm run start`.

---

## 14. Deployment Instructions (Vercel Hobby Tier)

1. Push the clean repository to GitHub (verify `.env.local` and private artifacts remain excluded).
2. Import the repository into Vercel (free Hobby tier).
3. Configure `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-3.8-flash`) under **Project Settings → Environment Variables** for Production, Preview, and Development.
4. Deploy (`npx vercel deploy --prod`) and verify the public URL in an incognito browser window without signing in.

---

## 15. Known Limitations

- **Primary model quota/latency fallback:** On shared free/project quotas, `gemini-3.8-flash` may return `429` or exceed `22s`, in which case BriefReady automatically falls back to `gemini-3.1-flash-lite` (~3.7s–25.9s observed in live production) and notifies the user cleanly in the UI.
- **Deterministic non-fuzzy matching:** Whitespace differences match automatically, while paraphrased wording or punctuation changes in a model quote are intentionally flagged for manual review rather than guessed.
- **Stateless single-session design:** Refreshing or closing the tab clears the current draft by design.
- **No external user-testing study:** Verified through automated unit/E2E tests, `@axe-core/playwright`, and live incognito production checks rather than formal third-party user interviews.

---

## 16. Future Roadmap

- **Phase 1 – Current Product (Delivered):** Evidence-backed extraction, `Confirmed` / `Unclear` / `Missing` classification, span-based multi-passage verification, editable Confirmed-only brief/checklist/questions, and PDF / Markdown / DOCX / print export.
- **Phase 2 – Workflow Improvements:** Optional opt-in local draft recovery, reusable freelance brief templates, document upload/import, and export styling options.
- **Phase 3 – Advanced Features:** Optional workspace accounts, client sign-off share links, multi-project organization, and brief version diffs.
- **Phase 4 – Integrations:** Email drafting connectors and project management integrations (Linear, Notion, Jira) following security review.

---

## 17. Live Links

- **Live Deployed App:** https://briefready-orpin.vercel.app
- **Public GitHub Repo:** https://github.com/ShubhamSingh3949/briefready-round2
