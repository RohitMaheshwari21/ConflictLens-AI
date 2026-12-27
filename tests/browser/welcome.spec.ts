import { test, expect } from "@playwright/test";
for (const width of [1440, 390, 320])
  test("welcome and practice " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 920 });
    await page.goto("/?welcome=1");
    const fit = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    await expect(
      page.getByRole("heading", { name: /Spot the conflict/ }),
    ).toBeVisible();
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("Created by Rohit Maheshwari");
    await expect(footer).toContainText(
      "© 2026 ConflictLens AI. All rights reserved.",
    );
    await fit();
    await page.screenshot({
      path: "docs/welcome-" + width + ".png",
      fullPage: true,
    });
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Quantity");
    await page.getByText("Draft a reply").click();
    await expect(page.getByLabel("Clarification message")).toHaveValue(
      /3 copies/,
    );
    await page.keyboard.press("Escape");
    await click("Larger text");
    await fit();
    await click("Quick tour");
    await click("Next");
    await click("Next");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Try a sample" })
      .click();
    await expect(footer).toContainText("Rohit Maheshwari");
    await click("Compare sources");
    await expect(page.getByText("Review decision")).toHaveCount(2);
    await page.getByText("See exact wording changes").click();
    await expect(page.locator(".wordRun ins").first()).toBeVisible();
    await expect(
      page.getByText("The second date is 2 days later."),
    ).toBeVisible();
    await click("Draft one message");
    await expect(page.getByLabel("Clarification message")).toHaveValue(
      /copies[\s\S]*deadline/i,
    );
    await fit();
    await click("Back to home");
    await click("Resume practice");
    await click("Continue review");
    await expect(page.getByText("Review decision")).toHaveCount(2);
    await fit();
  });
