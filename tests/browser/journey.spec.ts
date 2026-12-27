import { test, expect } from "@playwright/test";
import { samples } from "../../lib/fixtures";
for (const width of [1440, 390])
  test("review " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto("/");
    await page.getByText("Load sample").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("textarea").first()).toHaveValue(samples.A);
    await page.getByText("Load sample").blur();
    await page.screenshot({
      path: "docs/sample-" + width + ".png",
      fullPage: true,
    });
    await page.getByText("Compare sources").click();
    await expect(page.getByText("Review decision")).toHaveCount(2);
    await expect(
      page.getByRole("heading", { name: /Comparison results/ }),
    ).toBeFocused();
    await page.locator(".quote").first().click();
    await expect(page.locator("[role=dialog] mark")).toHaveText(
      "exactly three printed FYP copies",
    );
    await page.keyboard.press("Escape");
    await page.getByLabel("Sample for Client message").selectOption("E");
    await page.getByText("Compare sources").click();
    await expect(page.getByText(/Proposed revision/)).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      await page.getByText("Review decision").nth(i).click();
      await page.getByLabel("Accepted instruction").selectOption("right");
      await page.getByLabel("Decision or rationale").fill("Confirmed E");
      await page.getByRole("button", { name: "Resolve", exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    await page.getByRole("textbox", {name:"Client message"}).fill(samples.G);
    await page.getByText("Compare sources").click();
    await expect(page.getByText("Reopened",{exact:true})).toHaveCount(1);
    await expect(page.getByText(/Copy count changed after a decision/)).toBeVisible();
    await expect(page.getByLabel("Reopened issues")).toHaveText("1");
    await page.reload();
    await page.getByRole("button", { name: /Decisions/ }).click();
    await expect(page.locator("article")).toHaveCount(2);
    await page.getByText("Review decision").first().click();
    await expect(page.getByText("Confirmed E")).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });


