import { expect, test, vi } from "vitest";
import { createServer } from "node:http";
import { endpoint, mint } from "../../lib/server/mcp";
import { connect } from "../../lib/server/client";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { drizzle } from "drizzle-orm/pglite";
import { readFileSync } from "node:fs";
import { apply, create, read } from "../../lib/server/store";
import { samples } from "../../lib/fixtures";
import type { Tx } from "../../lib/server/store";
test("SDK over streamable HTTP", async () => {
  vi.stubEnv("MCP_SECRET", "x".repeat(40));
  vi.stubEnv("MCP_ISSUER", "test");
  vi.stubEnv("MCP_AUDIENCE", "local");
  const pg = new PGlite({ extensions: { vector } });
  for (const n of ["001", "002", "003"])
    await pg.exec(readFileSync("drizzle/" + n + ".sql", "utf8"));
  const orm = drizzle(pg);
  const db = async <T>(f: (tx: Tx) => Promise<T>) => orm.transaction(f);
  const seed = async (u: string) =>
    db(async (t) => {
      await create(t, u);
      await apply(t, u, u, 0, {
        op: "compare",
        sources: [
          { name: "A", text: samples.A },
          { name: "B", text: samples.B },
        ],
      });
      return read(t, u, u);
    });
  const s = await seed("a"),
    other = await seed("b");
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const b of req) body += b;
    const response = await endpoint(
      new Request(process.env.MCP_SERVER_URL!, {
        method: "POST",
        headers: req.headers as Record<string, string>,
        body,
      }),
      db,
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const url =
    "http://127.0.0.1:" +
    (server.address() as { port: number }).port +
    "/api/mcp";
  vi.stubEnv("MCP_SERVER_URL", url);
  try {
    expect(
      (
        await fetch(url, {
          method: "POST",
          headers: { Authorization: "Bearer invalid" },
        })
      ).status,
    ).toBe(401);
    await expect(connect(await mint("b", "a"))).rejects.toThrow();
    const client = await connect(await mint("a", "a"));
    try {
      expect((await client.listTools()).tools).toHaveLength(9);
      expect(
        JSON.stringify(
          await client.callTool({
            name: "get_evidence",
            arguments: { id: s.docs[0].id },
          }),
        ),
      ).toContain("three printed");
      for (const id of [other.docs[0].id, "bad"])
        expect(
          (await client.callTool({ name: "get_evidence", arguments: { id } }))
            .isError,
        ).toBe(true);
      expect((await client.listResources()).resources).toHaveLength(1);
      expect((await client.listPrompts()).prompts).toHaveLength(1);
    } finally {
      await client.close();
    }
    const editor = await connect(await mint("a", "a", "read resolve"));
    try {
      const cmd = {
        op: "decide" as const,
        status: "Resolved" as const,
        choice: "left" as const,
        note: "Confirmed",
        id: s.issues[0].id,
      };
      const approved = await db((t) => apply(t, "a", "a", 1, cmd, true));
      if (!("approval" in approved)) throw Error();
      const args = {
        id: cmd.id,
        choice: cmd.choice,
        note: cmd.note,
        rev: 1,
        approval: approved.approval,
      };
      expect(
        (
          await editor.callTool({
            name: "resolve_conflict",
            arguments: { ...args, note: "Changed" },
          })
        ).isError,
      ).toBe(true);
      expect(
        (await editor.callTool({ name: "resolve_conflict", arguments: args }))
          .isError,
      ).toBeFalsy();
      expect(
        (await editor.callTool({ name: "resolve_conflict", arguments: args }))
          .isError,
      ).toBe(true);
    } finally {
      await editor.close();
    }
  } finally {
    server.close();
    await pg.close();
    vi.unstubAllEnvs();
  }
}, 30000);
