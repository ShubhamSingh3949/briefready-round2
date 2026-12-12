# BriefReady

BriefReady helps freelancers and small teams turn one vague client request into an evidence-backed draft brief that separates explicit facts from uncertainty. The complete original request stays visible beside the review, and the user—not the AI—decides what is accurate and what to send to a client.

## Features (Round 2 MVP)

- **No-account single-request workflow:** Paste one client request (or fill one of three fictional demo presets) and select **Review**.
- **Side-by-side evidence view:** Keeps the complete original request visible beside the structured review and highlights verified verbatim quotes in place.
- **Fact vs. uncertainty separation:** Classifies extracted deliverables, features, dates, constraints, budgets, and responsibilities as **Confirmed**, **Unclear**, or **Missing** using both distinct text labels/icons and color.
- **Server-side exact quote verification:** Verifies every `Confirmed` and `Unclear` quote as an exact substring of the original request on the server. Unverified `Confirmed` items are downgraded to `Unclear` and flagged for manual review; `Missing` findings have no quotes.
- **Editable Confirmed-only outputs:**
  - Editable **Draft Brief** built strictly from `Confirmed` details, keeping unresolved items marked **To be confirmed**.
  - Editable **Deliverables Checklist** generated from explicit `Confirmed` deliverables only.
  - Prioritized, editable **Client Questions** ready to copy.
  - Per-section and complete-brief **Copy** buttons with visual confirmation, plus **Clear draft**.

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript
- **Styling & Icons:** Tailwind CSS `4.3.3`, `lucide-react`
- **AI & Validation:** `@google/genai` (`3.9.0`) with Gemini structured JSON output (`responseMimeType: "application/json"`, `responseSchema`), Zod (`4.6.7`)

## Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```bash
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash
```

- `GEMINI_API_KEY` (required): Used strictly on the server inside `app/api/review/route.ts` / `lib/gemini.ts`. Never exposed to the browser or prefixed with `NEXT_PUBLIC_`.
- `GEMINI_MODEL` (optional): Defaults to `gemini-3.8-flash`. If your Gemini API project uses a different Flash model (for example `gemini-3.5-flash` or `gemini-3.5-flash-lite`), set `GEMINI_MODEL` accordingly.

## Local Setup & Run

```bash
npm install
cp .env.example .env.local   # Add your GEMINI_API_KEY
npm run dev
```

Open `http://localhost:3000`.

### Production Build & Checks

```bash
npm test        # Unit & API validation tests (tsx --test)
npm run typecheck
npm run lint
npm run build
npm run start
```

## Deploying (e.g., Vercel Free Tier)

1. Push this repository to GitHub (`.env*` is ignored by `.gitignore`, while `.env.example` is tracked).
2. Import the repository into Vercel (or your Node.js host).
3. Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in the host's environment variables—do not commit secrets.
4. Deploy and test the public URL in an incognito window without signing in.

## Privacy & Data Handling

- **External AI processing:** Clicking **Review** sends the pasted request text to **Google Gemini** via the server-side `/api/review` route for structured analysis. Do not paste confidential, regulated, or sensitive client information.
- **No provider retention guarantees:** BriefReady cannot promise or control Google Gemini's provider-side retention behavior.
- **Session-only memory:** BriefReady has no accounts, no database, no `localStorage` persistence, and does not log pasted request bodies or model responses on the server. Closing or refreshing the tab clears the session.

## Known Limitations

- Requires a valid server-side `GEMINI_API_KEY` to run live reviews; without it, `/api/review` returns HTTP `503` (`MISSING_API_KEY`) and does not substitute mock data.
- Quote verification uses exact substring matching (`String.prototype.includes` after `\r\n` normalization), so minor whitespace/line-wrap differences in long multi-line quotes can cause an item to be downgraded for manual check.
- Single-request stateless workflow only (no project history, user accounts, file uploads, or PDF/DOCX export in this MVP).
