import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function expectNoCriticalA11yViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const critical = results.violations.filter((v) => v.impact === "critical");
  const serious = results.violations.filter((v) => v.impact === "serious");
  if (serious.length > 0) {
    console.warn(
      `[a11y serious @ ${label}]`,
      serious
        .map(
          (v) =>
            `${v.id} (${v.nodes.length}): ${v.help} -> ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
        )
        .join(" | "),
    );
  }
  expect(
    critical,
    critical.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`).join("; "),
  ).toEqual([]);
}

const fixture = JSON.parse(
  readFileSync(new URL("../src/contracts/fixtures/bakery.json", import.meta.url), "utf8"),
) as typeof import("../src/contracts/fixtures/bakery.json");

test.describe("BriefReady end-to-end flow", () => {
  test("paste -> PII mask -> ledger -> Builder edit/revert -> copy -> questions -> reconcile", async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    let sentAnalyzeBody = "";
    await page.route("**/api/analyze", async (route) => {
      sentAnalyzeBody = route.request().postData() ?? "";
      const parsed = JSON.parse(sentAnalyzeBody) as { text: string };
      const modernStart = parsed.text.indexOf("modern");
      const websiteStart = parsed.text.indexOf("website");
      const quicklyStart = parsed.text.indexOf("quickly");

      const items = fixture.response.items.map((item) => {
        if (item.slot === "deliverable" && websiteStart >= 0) {
          return {
            ...item,
            evidence: {
              quote: "website",
              start: websiteStart,
              end: websiteStart + "website".length,
              source: "request",
            },
          };
        }
        if (item.slot === "visual_style" && modernStart >= 0) {
          return {
            ...item,
            evidence: {
              quote: "modern",
              start: modernStart,
              end: modernStart + "modern".length,
              source: "request",
            },
          };
        }
        if (item.slot === "deadline" && quicklyStart >= 0) {
          return {
            ...item,
            evidence: {
              quote: "quickly",
              start: quicklyStart,
              end: quicklyStart + "quickly".length,
              source: "request",
            },
          };
        }
        return item;
      });

      const vagueHits = [
        ...(modernStart >= 0
          ? [{ term: "modern", start: modernStart, end: modernStart + "modern".length }]
          : []),
        ...(quicklyStart >= 0
          ? [{ term: "quickly", start: quicklyStart, end: quicklyStart + "quickly".length }]
          : []),
      ];

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...fixture.response,
          items,
          vagueHits,
        }),
      });
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Messy request/i })).toBeVisible();
    await expect(
      page.getByText("Supported personal details are masked before analysis"),
    ).toBeVisible();
    await expectNoCriticalA11yViolations(page, "landing");

    const rawRequest = "Hi Priya, email priya@bakery.com to build a modern website quickly.";
    const textarea = page.getByLabel("Client message");
    await textarea.fill(rawRequest);
    await expect(page.getByText(`${rawRequest.length} / 4000`)).toBeVisible();

    await page.getByRole("button", { name: "Analyze request" }).click();

    // Verify PII was masked before leaving the browser
    expect(sentAnalyzeBody).not.toContain("priya@bakery.com");
    expect(sentAnalyzeBody).not.toContain("Priya");

    // Verify header counts & two-column review workspace
    const summary = page.getByLabel("Decision summary counts");
    await expect(summary).toContainText("1 Confirmed");
    await expect(summary).toContainText("2 Unclear");
    await expect(summary).toContainText("6 Missing");

    const workspace = page.getByTestId("review-workspace");
    await expect(workspace).toBeVisible();
    await expectNoCriticalA11yViolations(page, "landing");

    // Hover/focus sync between Ledger card and Original Request highlight
    const deadlineCard = page.locator('li[data-slot="deadline"]');
    await deadlineCard.focus();
    const quicklyMark = page.locator('mark[data-slots="deadline"]');
    await expect(quicklyMark).toHaveAttribute("data-active", "true");

    // Expand Deadline accordion and apply inline Builder decision edit
    await deadlineCard.getByRole("button", { name: /Deadline/i }).click();
    await page.getByRole("button", { name: "Set Builder decision for Deadline" }).click();
    await page.getByLabel("Builder decision for Deadline").fill("2 weeks");
    await page.getByRole("button", { name: "Save Builder decision" }).click();

    await expect(deadlineCard).toHaveAttribute("data-status", "user_set");
    await expect(summary).toContainText("1 Builder decision");
    await expect(page.locator(".tiptap-brief")).toContainText("2 weeks (Builder decision)");

    // Copy brief (Markdown) from dropdown menu
    await page.getByRole("button", { name: "Copy brief" }).click();
    await page.getByRole("menuitem", { name: "Copy as Markdown" }).click();
    await expect(page.getByRole("button", { name: "Brief copied (MD)" })).toBeVisible();
    const copiedBrief = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedBrief).toContain("## Project Brief");
    expect(copiedBrief).toContain("2 weeks (Builder decision)");

    // Switch to Client questions tab and copy friendly questions
    await page.getByRole("tab", { name: /Client questions/i }).click();
    await expectNoCriticalA11yViolations(page, "client-questions");
    await page.getByRole("button", { name: "Copy friendly questions" }).click();
    await expect(page.getByRole("button", { name: "Questions copied" })).toBeVisible();
    const copiedQuestions = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedQuestions).toContain("When do you need the site live?");

    // Return to Review tab and verify Revert Builder decision
    await page.getByRole("tab", { name: "Review" }).click();
    await page.getByRole("button", { name: "Revert Deadline to previous status" }).click();
    await expect(deadlineCard).toHaveAttribute("data-status", "unclear");
    await expect(summary).toContainText("2 Unclear");

    // Phase 3 reconciliation via Client reply tab
    await page.route("**/api/reconcile", async (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}") as {
        items: typeof fixture.response.items;
      };
      const updatedItems = body.items.map((item) =>
        item.slot === "pages"
          ? {
              ...item,
              status: "confirmed",
              confirmedBy: "reply",
              value: "5 pages",
              evidence: { quote: "5 pages", start: 4, end: 11, source: "reply" },
              spread: 0,
            }
          : item,
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: updatedItems,
          conflicts: [
            {
              slot: "deliverable",
              existing: "website",
              incoming: "ecommerce store",
              evidence: { quote: "ecommerce store", start: 19, end: 34, source: "reply" },
            },
          ],
          questions: [],
        }),
      });
    });

    await page.getByRole("tab", { name: /Client reply/i }).click();
    await expectNoCriticalA11yViolations(page, "client-reply");
    await page.getByLabel("Client reply message").fill("Use 5 pages and an ecommerce store.");
    await page.getByRole("button", { name: "Reconcile reply" }).click();

    await expect(page.getByText("1 item confirmed from the client reply.")).toBeVisible();
    await expect(page.getByText("Conflicts to resolve (1)")).toBeVisible();

    await page.getByRole("button", { name: "Use client reply" }).click();
    await expect(page.getByText("Conflicts to resolve (1)")).toHaveCount(0);

    await page.getByRole("tab", { name: "Review" }).click();
    await expect(page.locator('li[data-slot="pages"]')).toContainText("From reply");
    await page.locator('li[data-slot="deliverable"]').getByRole("button").first().click();
    await expect(page.locator('li[data-slot="deliverable"]')).toContainText("ecommerce store");
  });

  test("handles error retry, rules_only mode, and mobile stacking", async ({ page }) => {
    let attempts = 0;
    await page.route("**/api/analyze", async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Temporary server error" }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...fixture.response,
          mode: "rules_only",
        }),
      });
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    await page.getByRole("button", { name: "Try sample request" }).click();
    await page.getByRole("button", { name: "Analyze request" }).click();

    const alert = page.getByRole("alert").filter({ hasText: "Temporary server error" });
    await expect(alert).toBeVisible();
    await page.getByRole("button", { name: "Retry" }).click();

    await expect(page.getByText("Rules-only fallback mode:")).toBeVisible();
    await expectNoCriticalA11yViolations(page, "landing");

    const origBox = await page.getByRole("heading", { name: "Original Request" }).boundingBox();
    const ledgerBox = await page.getByRole("heading", { name: "Decision ledger" }).boundingBox();
    const briefBox = await page.getByRole("heading", { name: "Draft brief" }).boundingBox();

    expect(origBox && ledgerBox && briefBox).toBeTruthy();
    expect(ledgerBox!.y).toBeGreaterThan(origBox!.y);
    expect(briefBox!.y).toBeGreaterThan(ledgerBox!.y);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
