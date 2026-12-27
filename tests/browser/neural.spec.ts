import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
test("on-device paraphrase search stays local", async ({ page }) => {
  test.skip(
    !existsSync("public/workers/models/multilingual/onnx/model_quantized.onnx"),
    "Run npm run model first",
  );
  const external: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "127.0.0.1")
      external.push(new URL(r.url()).hostname);
  });
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Original requirement" })
    .fill("The customer can cancel their subscription at any time");
  await page
    .getByRole("textbox", { name: "Client message" })
    .fill("The final report is due Monday");
  await page.getByText("Compare sources").click();
  await expect(page.getByText(/Limited evidence/)).toBeVisible();
  await page.getByRole("button", { name: "Sources", exact: true }).click();
  await page.getByLabel("Use multilingual search on this device").check();
  const input = page.getByLabel("Search sources");
  await input.fill("How do I terminate my membership?");
  await expect(page.getByText(/Hybrid search/)).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/customer can cancel/)).toBeVisible();
  await input.fill("weather forecast");
  await expect(page.getByText(/Insufficient evidence/)).toBeVisible({
    timeout: 8000,
  });
  expect(external).toEqual([]);
});
