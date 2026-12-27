import { test, expect, vi } from "vitest";
import { bounded } from "../../lib/server/body";
import { identity, mint } from "../../lib/server/mcp";
import { SignJWT } from "jose";
import { report } from "../../lib/report";
import { empty, change } from "../../lib/domain";
import { samples } from "../../lib/fixtures";
test("check expiry, scope and audience", async () => {
  const secret = "x".repeat(40);
  vi.stubEnv("MCP_SECRET", secret);
  vi.stubEnv("MCP_ISSUER", "owner");
  vi.stubEnv("MCP_AUDIENCE", "local");
  const token = await mint("a", "w");
  expect((await identity(token)).scope).toBe("read");
  await expect(identity(await mint("a", "w", "admin"))).rejects.toThrow();
  const old = await new SignJWT({ scope: "read", workspace: "w" })
    .setSubject("a")
    .setIssuedAt()
    .setExpirationTime(1)
    .setAudience("local")
    .setIssuer("owner")
    .setProtectedHeader({ alg: "HS256" })
    .sign(new TextEncoder().encode(secret));
  await expect(identity(old)).rejects.toThrow();
  vi.stubEnv("MCP_AUDIENCE", "other");
  await expect(identity(token)).rejects.toThrow();
  vi.unstubAllEnvs();
});
test("bound decoded requests and guard spreadsheet cells", async () => {
  await expect(
    bounded(
      new Request("http://localhost", {
        method: "POST",
        body: "x".repeat(100),
      }),
      50,
    ),
  ).rejects.toThrow(RangeError);
  const s = await change(
    empty(),
    {
      op: "compare",
      sources: [
        { name: "=SUM(A2)", text: samples.A },
        { name: "B", text: samples.B },
      ],
    },
    "a",
  );
  expect(report(s)[2][3]).toMatch(/^'=/);
});
