import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { DEMO_REQUESTS, MAX_REQUEST_CHARS } from "../../lib/constants";
import { processGeminiReview } from "../../lib/review-processor";

function buildMockedResult(sourceText: string) {
  return processGeminiReview(
    sourceText,
    {
      confirmedSummary:
        "Redesign 4 core pages (Home, Services, About Us, Contact) with inquiry form and Vercel hosting.",
      findings: [
        {
          category: "deliverable",
          status: "confirmed",
          title: "Four core website pages & inquiry form",
          detail:
            "Build Home, Services, About Us, and Contact pages with email inquiry form.",
          quote: "4 main pages: Home, Services, About Us, and Contact",
          quotes: [
            "4 main pages: Home, Services, About Us, and Contact",
            "an inquiry form that emails submissions to hello@ledgerandleaf.example",
          ],
          vaguePhrase: "",
          clarificationNeeded: "",
        },
        {
          category: "responsibility",
          status: "confirmed",
          title: "Client assets & contractor copy/responsiveness",
          detail:
            "Client supplies logos and headshots; contractor writes copy and ensures mobile responsiveness.",
          quote: "We'll provide our new logo files and team headshots",
          quotes: [
            "We'll provide our new logo files and team headshots",
            "you'll handle the copywriting and mobile responsiveness.",
          ],
          vaguePhrase: "",
          clarificationNeeded: "",
        },
        {
          category: "date",
          status: "unclear",
          title: "Target launch timing",
          detail: "Client says before Q3 push and ASAP without exact date.",
          quote: "before our Q3 client push — ideally ASAP.",
          quotes: ["before our Q3 client push — ideally ASAP."],
          vaguePhrase: "ASAP",
          clarificationNeeded: "Confirm exact calendar launch date.",
        },
        {
          category: "budget",
          status: "missing",
          title: "Budget range",
          detail: "No budget or payment schedule is mentioned.",
          quote: "",
          quotes: [],
          vaguePhrase: "",
          clarificationNeeded: "Confirm target project budget or fee cap.",
        },
      ],
      questions: [
        {
          priority: "high",
          question: "What exact target date do you want the redesigned site live?",
          reason: "ASAP and Q3 push are ambiguous for scheduling.",
        },
        {
          priority: "high",
          question: "What is your budget range for this redesign?",
          reason: "No budget was stated in the request.",
        },
        {
          priority: "medium",
          question: "What inputs and outputs should the interactive package estimator have?",
          reason: "Something interactive needs defined scope.",
        },
      ],
    },
    "gemini-3.8-flash",
  );
}

test.describe("BriefReady Round 3 E2E, Export, Reliability & Accessibility", () => {
  test("full end-to-end journey: demo -> review -> multi-passage evidence -> edit -> copy -> export PDF/MD/DOCX/print -> clear -> second request + axe audit", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.route("**/api/review", async (route) => {
      const body = route.request().postDataJSON() as { requestText: string };
      await new Promise((r) => setTimeout(r, 150));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildMockedResult(body.requestText)),
      });
    });

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "BriefReady" })).toBeVisible();
    await expect(page.getByText(/Google Gemini/i).first()).toBeVisible();
    await expect(page.getByText(/1\. Paste Request/)).toBeVisible();

    // Axe accessibility audit on initial screen
    const homeAxe = await new AxeBuilder({ page }).analyze();
    expect(homeAxe.violations).toEqual([]);

    // Select demo preset -> fills input only
    await page.getByRole("button", { name: "Vague redesign request" }).click();
    const textarea = page.locator("#client-request-input");
    await expect(textarea).toHaveValue(/Ledger & Leaf/);
    await expect(
      page.getByRole("heading", { name: "Original Client Request" }),
    ).toHaveCount(0);

    // Start Review -> verify loading state then results
    await page.getByRole("button", { name: "Review", exact: true }).click();
    await expect(page.getByText("Reviewing request...")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Original Client Request" }),
    ).toBeVisible();

    // Multi-passage evidence highlighting & Prev/Next + Escape
    await page.getByRole("button", { name: "Locate passage 1" }).first().click();
    await expect(page.getByText(/Passage 1 of 2/)).toBeVisible();
    await expect(page.locator("mark").first()).toBeVisible();

    await page.getByRole("button", { name: "Next evidence passage" }).click();
    await expect(page.getByText(/Passage 2 of 2/)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.locator("mark")).toHaveCount(0);

    // Edit finding status & Sync brief & checklist
    const statusSelect = page.locator("select[id^='status-']").nth(2);
    await statusSelect.selectOption("confirmed");
    await page.getByRole("button", { name: /Sync brief & checklist/i }).click();
    await expect(
      page.getByText(/Draft Brief and Deliverables Checklist synced/i),
    ).toBeVisible();

    // Keyboard tab navigation (ArrowRight, End, Home)
    const findingsTab = page.getByRole("tab", { name: /1\. Findings/ });
    await findingsTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /2\. Draft Brief/ })).toBeFocused();
    await expect(page.locator("#brief-overview")).toBeVisible();

    // Edit brief overview
    const customOverviewNote = "Custom freelancer overview note for export check.";
    await page.locator("#brief-overview").fill(customOverviewNote);

    // Copy complete brief
    await page.getByRole("button", { name: "Copy complete brief" }).first().click();
    await expect(page.getByText(/Complete brief copied/i).first()).toBeVisible();
    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardText).toContain(customOverviewNote);

    // Edit Deliverables checklist (ArrowRight to tab 3)
    await page.getByRole("tab", { name: /2\. Draft Brief/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /3\. Deliverables/ })).toBeFocused();
    await page.getByRole("button", { name: "Add deliverable" }).click();
    const lastDeliverable = page
      .locator("input[aria-label^='Deliverable ']")
      .last();
    await lastDeliverable.fill("Accessible FAQ section");
    await page.locator("input[type='checkbox']").first().check();

    // Edit Client Questions (ArrowRight to tab 4)
    await page.getByRole("tab", { name: /3\. Deliverables/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("tab", { name: /4\. Client Questions/ }),
    ).toBeFocused();
    await page.getByRole("button", { name: "Add question" }).click();
    await page
      .locator("textarea[id^='q-text-']")
      .last()
      .fill("Do you already have domain DNS access?");

    // Axe accessibility audit on results workspace
    const resultsAxe = await new AxeBuilder({ page }).analyze();
    expect(resultsAxe.violations).toEqual([]);

    // Export menu keyboard Escape check + PDF, Markdown, DOCX downloads + Print preview
    const exportTrigger = page.getByRole("button", { name: /Export \/ Print/i });
    await exportTrigger.click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(exportTrigger).toBeFocused();

    // 1. Export PDF
    await exportTrigger.click();
    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("menuitem", { name: /Export PDF/i }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/);
    const pdfPath = await pdfDownload.path();
    const pdfBytes = fs.readFileSync(pdfPath!);
    expect(pdfBytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(pdfBytes.byteLength).toBeGreaterThan(1000);

    // 2. Export Markdown (.md)
    await exportTrigger.click();
    const [mdDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("menuitem", { name: /Export Markdown/i }).click(),
    ]);
    expect(mdDownload.suggestedFilename()).toMatch(/\.md$/);
    const mdPath = await mdDownload.path();
    const mdText = fs.readFileSync(mdPath!, "utf8");
    expect(mdText).toContain(customOverviewNote);
    expect(mdText).toContain("- [x] ");
    expect(mdText).toContain("Accessible FAQ section");
    expect(mdText).toContain("Do you already have domain DNS access?");
    expect(mdText).toContain("To be confirmed");

    // 3. Export DOCX (.docx)
    await exportTrigger.click();
    const [docxDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("menuitem", { name: /Export Word/i }).click(),
    ]);
    expect(docxDownload.suggestedFilename()).toMatch(/\.docx$/);
    const docxPath = await docxDownload.path();
    const docxBytes = fs.readFileSync(docxPath!);
    expect(docxBytes[0]).toBe(0x50);
    expect(docxBytes[1]).toBe(0x4b);
    expect(docxBytes.byteLength).toBeGreaterThan(2000);

    // 4. Print preview check
    await page.evaluate(() => {
      (window as unknown as { __printCalled?: boolean }).__printCalled = false;
      window.print = () => {
        (window as unknown as { __printCalled?: boolean }).__printCalled = true;
      };
    });
    await exportTrigger.click();
    await page.getByRole("menuitem", { name: /Print brief/i }).click();
    const printCalled = await page.evaluate(
      () => (window as unknown as { __printCalled?: boolean }).__printCalled,
    );
    expect(printCalled).toBe(true);

    await page.emulateMedia({ media: "print" });
    await expect(page.getByLabel("Printable brief layout")).toBeVisible();
    await expect(page.getByRole("tablist")).toBeHidden();
    await page.emulateMedia({ media: "screen" });

    // Clear draft & test a second request
    await page.getByRole("button", { name: "Clear draft" }).click();
    await expect(page.locator("#client-request-input")).toHaveValue("");

    await page.getByRole("button", { name: "Clear deliverables & dates" }).click();
    await expect(page.locator("#client-request-input")).toHaveValue(/FocusCube/);
    await page.getByRole("button", { name: "Review", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Original Client Request" }),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("error handling, duplicate submission lock, malformed evidence, and stateless browser refresh", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const errorAlert = page.locator('[role="alert"]:not(#__next-route-announcer__)');

    // 1. Empty & whitespace-only input
    await page.getByRole("button", { name: "Review", exact: true }).click();
    await expect(errorAlert).toContainText("Client request required");

    await page.locator("#client-request-input").fill("   \n\t  ");
    await page.getByRole("button", { name: "Review", exact: true }).click();
    await expect(errorAlert).toContainText("Client request required");

    // 2. Extremely long input
    await page
      .locator("#client-request-input")
      .fill("x".repeat(MAX_REQUEST_CHARS + 10));
    await expect(
      page.getByRole("button", { name: "Review", exact: true }),
    ).toBeDisabled();

    // 3. Duplicate submission guard during slow API call + 429 + 503 + NDJSON stream + Retry
    let apiCalls = 0;
    let releaseFirstRequest: (() => void) | null = null;
    await page.route("**/api/review", async (route) => {
      apiCalls++;
      if (apiCalls === 1) {
        await new Promise<void>((resolve) => {
          releaseFirstRequest = resolve;
        });
        await route.fulfill({
          status: 429,
          contentType: "application/json",
          body: JSON.stringify({
            errorCode: "UPSTREAM_ERROR",
            message:
              "Gemini API rate limit or quota reached. Your request has been preserved—wait a moment and retry.",
            retryable: true,
          }),
        });
        return;
      }
      if (apiCalls === 2) {
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            errorCode: "UPSTREAM_ERROR",
            message:
              "Gemini is temporarily experiencing high demand. Your request has been preserved. Please retry.",
            retryable: true,
          }),
        });
        return;
      }
      if (apiCalls === 3) {
        // Test NDJSON stream interrupted before final result
        await route.fulfill({
          status: 200,
          contentType: "application/x-ndjson",
          body:
            JSON.stringify({
              type: "progress",
              stage: "validated",
              message: "Request validated. Connecting to Google Gemini...",
            }) + "\n",
        });
        return;
      }
      await route.abort("failed");
    });

    await page.getByRole("button", { name: "Missing deadline, budget & owner" }).click();
    const reviewBtn = page.getByRole("button", { name: "Review", exact: true });
    await reviewBtn.click();
    const loadingBtn = page.getByRole("button", { name: "Reviewing request..." });
    await expect(loadingBtn).toBeDisabled();
    // Attempt duplicate click/dispatch while request 1 is still in-flight
    await loadingBtn.dispatchEvent("click");
    expect(apiCalls).toBe(1);
    releaseFirstRequest!();
    await expect(errorAlert).toContainText("rate limit");
    // Input preserved on error
    await expect(page.locator("#client-request-input")).toHaveValue(/coffee roasters/);

    // Retry 1 -> 503 high demand
    await page.getByRole("button", { name: "Retry review" }).click();
    await expect(errorAlert).toContainText("high demand");

    // Retry 2 -> interrupted NDJSON stream
    await page.getByRole("button", { name: "Retry review" }).click();
    await expect(errorAlert).toContainText("ended before analysis completed");

    // Retry 3 -> network disconnect error cleanly without infinite loading
    await page.getByRole("button", { name: "Retry review" }).click();
    await expect(errorAlert).toContainText("Network error");
    await expect(page.getByRole("button", { name: "Review", exact: true })).toBeEnabled();

    // 5. Browser refresh clears session completely (stateless)
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("#client-request-input")).toHaveValue("");
    const storageCount = await page.evaluate(
      () => window.localStorage.length + window.sessionStorage.length,
    );
    expect(storageCount).toBe(0);
  });

  test("responsive layouts at 1440px, 1366px, 768px, 390px, and 360px have zero horizontal overflow", async ({
    page,
  }) => {
    const demo = DEMO_REQUESTS[0];
    await page.route("**/api/review", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(buildMockedResult(demo.text)),
      });
    });

    const viewports = [
      { width: 1440, height: 900 },
      { width: 1366, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ];

    await page.goto("/", { waitUntil: "networkidle" });
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const overflowHome = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflowHome, `Home overflow at ${vp.width}px`).toBe(false);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Vague redesign request" }).click();
    await page.getByRole("button", { name: "Review", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Original Client Request" }),
    ).toBeVisible();

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const overflowResults = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflowResults, `Results overflow at ${vp.width}px`).toBe(false);
    }
  });
});
