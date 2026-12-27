import { expect, test } from "@playwright/test";
test("no demo access to protected routes", async ({ request }) => {
  for (const path of ["mcp", "sample", "workspace"]) {
    const r = await request.post("/api/" + path, {
      data: { workspace: "stranger", op: "read" },
    });
    expect(r.status()).toBe(403);
  }
  expect((await request.get("/api/auth/session")).status()).toBe(404);
});
