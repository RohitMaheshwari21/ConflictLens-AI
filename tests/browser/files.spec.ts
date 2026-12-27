import { test, expect } from "@playwright/test";
import { jsPDF } from "jspdf";
import JSZip from "jszip";
import { samples } from "../../lib/fixtures";
test("files and export", async ({ page }) => {
  await page.goto("/");
  // Wait for hydration before dispatching the first file input event.
  await expect(
    page.getByRole("button", { name: "Compare sources" }),
  ).toBeEnabled({ timeout: 15000 });
  const upload = async (name: string, mimeType: string, buffer: Buffer) =>
    page.locator("#file0").setInputFiles({ name, mimeType, buffer });
  const box = page.locator("textarea").first();
  await upload("bad.pdf", "application/pdf", Buffer.from("bad"));
  await expect(page.getByText(/Unsupported, protected/)).toBeVisible({
    timeout: 15000,
  });
  await upload(
    "chat.txt",
    "text/plain",
    Buffer.from("12/12/26, 12:00 - Client: " + samples.B),
  );
  await expect(box).toHaveValue(/jama/);
  const pdf = new jsPDF();
  pdf.setFontSize(10);
  pdf.text(samples.A, 10, 10);
  await upload(
    "brief.pdf",
    "application/pdf",
    Buffer.from(pdf.output("arraybuffer")),
  );
  await expect(box).toHaveValue(/printed/, { timeout: 10000 });
  const zip = new JSZip();
  zip.file(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>' +
      samples.C +
      "</w:t></w:r></w:p></w:body></w:document>",
  );
  await upload(
    "report.docx",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    await zip.generateAsync({ type: "nodebuffer" }),
  );
  await expect(box).toHaveValue(/Section B/);
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = 120;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 800, 120);
    ctx.fillStyle = "black";
    ctx.font = "44px Arial";
    ctx.fillText("Submit three printed copies", 40, 73);
    return c.toDataURL().split(",")[1];
  });
  await upload("screen.png", "image/png", Buffer.from(png, "base64"));
  await expect(page.getByText(/OCR may/)).toBeVisible({ timeout: 25000 });
  await expect(box).toHaveValue(/three/);
  await page.getByText("Load sample").click();
  await page.getByText("Compare sources").click();
  await expect(page.getByText("Review decision")).toHaveCount(2);
  await page.getByText("Decisions", { exact: true }).click();
  for (const f of ["CSV", "PDF"]) {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: f }).click();
    expect((await download).suggestedFilename()).toBe(
      "review." + f.toLowerCase(),
    );
  }
});
