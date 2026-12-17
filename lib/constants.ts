export const MAX_REQUEST_CHARS = 12_000;
export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
export const DEFAULT_FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";
export const PRIMARY_ATTEMPT_TIMEOUT_MS = 22_000;
export const FALLBACK_ATTEMPT_TIMEOUT_MS = 28_000;

export const CATEGORY_LABELS: Record<string, string> = {
  deliverable: "Deliverable",
  feature: "Feature",
  date: "Date / Timeline",
  constraint: "Constraint",
  budget: "Budget",
  responsibility: "Responsibility",
  other: "Other",
};

export const STATUS_LABELS: Record<string, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
};

export const PRIORITY_LABELS: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export interface DemoRequestPreset {
  id: string;
  label: string;
  description: string;
  text: string;
}

export const DEMO_REQUESTS: DemoRequestPreset[] = [
  {
    id: "vague-agency",
    label: "Vague redesign request",
    description: "Has some concrete pages mixed with vague terms like 'modern' and 'ASAP', plus missing budget.",
    text: `Hi there,

We need a modern website redesign for our boutique accounting firm, Ledger & Leaf, before our Q3 client push — ideally ASAP.

We definitely need 4 main pages: Home, Services, About Us, and Contact with an inquiry form that emails submissions to hello@ledgerandleaf.example. We'll provide our new logo files and team headshots, and you'll handle the copywriting and mobile responsiveness.

Make sure it feels clean, trustworthy, and fast on mobile, with something interactive for potential clients to estimate what package fits them. Hosting should stay on our existing Vercel account. Let's aim to kick off this week if you can send over a quick plan!`,
  },
  {
    id: "clear-deliverables",
    label: "Clear deliverables & dates",
    description: "Explicit deliverables, fixed launch date, stated budget cap, and clear asset ownership.",
    text: `Hello,

We are hiring a freelance developer to build a single-page product launch site for our hardware timer, FocusCube.

Confirmed deliverables:
1. Responsive landing page built in Next.js and Tailwind CSS.
2. Email waitlist signup form connected to our Mailchimp list via API.
3. Three product feature sections, an FAQ accordion (6 questions), and a footer with privacy policy link.

Timeline & constraints:
- Final staging preview due by May 14, 2027.
- Public launch on May 21, 2027.
- Fixed budget cap: $2,800 USD total.
- Must score 90+ on Lighthouse mobile performance and support keyboard navigation.

Responsibilities:
- Client (FocusCube) will supply all final copy, product photos, and Mailchimp API credentials by May 2, 2027.
- Contractor will handle UI implementation, form validation, and deployment to our Vercel team workspace.`,
  },
  {
    id: "missing-basics",
    label: "Missing deadline, budget & owner",
    description: "Short client message missing timeline, budget, and who provides content/assets.",
    text: `Hey! Saw your portfolio and loved your work. We're launching a B2B SaaS analytics dashboard for independent coffee roasters and need help getting an MVP ready for early pilot customers.

We want user login, a CSV upload screen for weekly roast batches, and a clean dashboard showing yield and waste trends. Needs to look sharp and work well for non-technical roastery managers.`,
  },
];
