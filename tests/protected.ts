import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { encode } from "next-auth/jwt";
import { SignJWT } from "jose";
import { chromium, expect } from "@playwright/test";
import { samples } from "../lib/fixtures";
import { setTimeout as delay } from "node:timers/promises";

async function inspect(origin: string, key: string, id: string) {
  const token = await new SignJWT({ workspace: "owner", scope: "read" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuer("suite")
    .setAudience("test")
    .setIssuedAt()
    .setExpirationTime("2m")
    .sign(new TextEncoder().encode(key));
  const checks = [
    ["list_documents", "tools/list"],
    ["conflictlens://documents", "resources/list"],
    ["review", "prompts/list"],
    [
      "three printed",
      "tools/call",
      "--tool-name",
      "get_evidence",
      "--tool-arg",
      "id=" + id,
    ],
  ];
  for (const [expected, method, ...args] of checks) {
    const child = spawn(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
 import {readFileSync} from 'node:fs'
 process.argv.splice(1,0,'inspector')
 process.argv.push('--header','Authorization: Bearer '+readFileSync(0,'utf8'))
 const {runCli}=await import('./node_modules/@modelcontextprotocol/inspector/clients/cli/build/index.js');await runCli(process.argv)
 `,
        "--",
        origin + "/api/mcp",
        "--transport",
        "http",
        "--method",
        method,
        ...args,
      ],
      { windowsHide: true, timeout: 25000 },
    );
    let output = "";
    child.stdout.on("data", (b) => (output += b));
    child.stderr.resume();
    child.stdin.end(token);
    const status = await new Promise((resolve) => child.once("close", resolve));
    assert.ok(
      status === 0 && output.includes(expected),
      "Inspector failed at " + method,
    );
    console.log("Inspector passed", method);
  }
}
async function test() {
  const db = new PGlite({ extensions: { vector } });
  for (const n of ["001", "002", "003"])
    await db.exec(readFileSync("drizzle/" + n + ".sql", "utf8"));
  const socket = new PGLiteSocketServer({
    db,
    port: 0,
    host: "127.0.0.1",
    maxConnections: 10,
  });
  await socket.start();
  const port = 34000 + Math.floor(Math.random() * 5000);
  const origin = "http://127.0.0.1:" + port;
  const secret = randomBytes(32).toString("hex");
  const mcpSecret = randomBytes(32).toString("hex");
  const cookieName = "authjs.session-token";
  const neural = existsSync(
    ".local/models/multilingual/onnx/model_quantized.onnx",
  );
  const proc = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      windowsHide: true,
      stdio: "inherit",
      env: {
        ...process.env,
        APP_MODE: "protected",
        AUTH_URL: origin,
        AUTH_SECRET: secret,
        AUTH_GOOGLE_ID: "synthetic",
        AUTH_GOOGLE_SECRET: "synthetic",
        DATABASE_URL:
          "postgres://postgres:postgres@" +
          socket.getServerConn() +
          "/postgres",
        MCP_ISSUER: "suite",
        MCP_AUDIENCE: "test",
        MCP_SECRET: mcpSecret,
        MCP_SERVER_URL: origin + "/api/mcp",
        LOCAL_EMBEDDINGS: neural ? "1" : "0",
        GROQ_API_KEY: "",
        NVIDIA_API_KEY: "",
        NVIDIA_MODEL: "",
      },
    },
  );
  const session = async (sub: string, maxAge = 600) =>
    encode({
      secret,
      salt: cookieName,
      token: { sub, name: "Fixture" },
      maxAge,
    });
  const post = async (cookie: string, input: object, expected = 200) => {
    const r = await fetch(origin + "/api/workspace", {
      method: "POST",
      headers: {
        Cookie: cookieName + "=" + cookie,
        Origin: origin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ workspace: "owner", ...input }),
      signal: AbortSignal.timeout(30000),
    });
    const body = await r.json();
    assert.equal(
      r.status,
      expected,
      String(body.error ?? "Unexpected status") +
        " " +
        JSON.stringify(Object.keys(input)),
    );
    return body;
  };
  try {
    for (let i = 0; i < 80; i++) {
      if (proc.exitCode !== null) throw Error("Server exited");
      if (
        await fetch(origin)
          .then((r) => r.ok)
          .catch(() => false)
      )
        break;
      await delay(250);
    }
    const owner = await session("owner"),
      viewer = await session("viewer");
    await post("", { op: "read" }, 401);
    await post(await session("owner", -3600), { op: "read" }, 401);
    for (const token of [owner, viewer]) {
      const r = await fetch(origin, {
        headers: { Cookie: cookieName + "=" + token },
      });
      assert.match(
        (await r.text()).includes("Compare requirements")
          ? "ok"
          : "workspace failed",
        /ok/,
      );
    }
    await post(viewer, { op: "read" }, 403);
    await post(owner, { op: "member", account: "viewer", role: "viewer" });
    await post(viewer, { op: "read" });
    const compare = {
      op: "apply",
      rev: 0,
      cmd: {
        op: "compare",
        sources: [
          { name: "A", text: samples.A },
          { name: "B", text: samples.B },
        ],
      },
    };
    await post(viewer, compare, 403);
    const s = await post(owner, compare);
    assert.equal(s.issues.length, 2);
    await inspect(origin, mcpSecret, s.docs[0].id);
    await post(
      viewer,
      { op: "approve", rev: 1, cmd: { op: "delete", id: s.docs[0].id } },
      403,
    );
    const job = { op: "agent", left: s.docs[0].id, right: s.docs[1].id };
    await post(viewer, { ...job, operation: "start" }, 403);
    assert.equal(
      (await post(owner, { ...job, operation: "start" })).status,
      "queued",
    );
    for (let i = 1; i <= 3; i++) {
      const next = await post(owner, { ...job, operation: "resume" });
      assert.equal(next.step, i, JSON.stringify(next));
      if (i === 1)
        assert.equal(
          (await post(owner, { ...job, operation: "start" })).step,
          1,
        );
      if (i === 3) {
        assert.equal(next.status, "succeeded");
        assert.equal(next.summary.findings, 2);
      }
    }
    const cancel = { ...job, left: job.right, right: job.left };
    await post(owner, { ...cancel, operation: "start" });
    assert.equal(
      (await post(owner, { ...cancel, operation: "cancel" })).status,
      "cancelled",
    );
    assert.equal(
      (await post(owner, { ...cancel, operation: "resume" })).status,
      "cancelled",
    );
    const hits = await post(viewer, { op: "search", query: "copies" });
    assert.ok(hits.length);
    if (neural) {
      assert.ok(
        hits.some((x: { semantic: number }) => x.semantic > 0),
        "Missing real neural vectors",
      );
      const extra = await post(owner, {
        op: "apply",
        rev: s.rev,
        cmd: {
          op: "compare",
          sources: [
            {
              name: "Policy",
              text: "The customer can cancel their subscription at any time",
            },
            { name: "Misc", text: "The final report is due Monday" },
          ],
        },
      });
      const paraphrase = await post(viewer, {
        op: "search",
        query: "How do I terminate my membership?",
      });
      assert.equal(paraphrase[0]?.id, extra.docs[2].id);
      assert.equal(
        (await post(viewer, { op: "search", query: "weather forecast" }))
          .length,
        0,
      );
    }
    await post(owner, { op: "member", account: "viewer", role: "remove" });
    await post(viewer, { op: "search", query: "copies" }, 403);
    console.log(
      "Protected HTTP passed including encrypted test sessions, expiry, membership, MCP checkpoints and pgvector. Neural model enabled:",
      neural,
    );
    const browser = await chromium.launch({
      channel: process.platform === "win32" ? "chrome" : undefined,
    });
    try {
      const ctx = await browser.newContext();
      await ctx.addCookies([
        {
          name: cookieName,
          value: await session("pilot"),
          url: origin,
          httpOnly: true,
        },
      ]);
      const page = await ctx.newPage();
      await page.goto(origin);
      await page.getByText("Load sample").click();
      await page.getByText("Compare sources").click();
      await expect(page.getByText(/MCP verified/)).toBeVisible({
        timeout: 30000,
      });
      await page.getByText("Review decision").first().click();
      await page.getByLabel("Accepted instruction").selectOption("right");
      await page.getByLabel("Decision or rationale").fill("Client confirmed");
      await page.getByRole("button", { name: "Resolve", exact: true }).click();
      await expect(page.getByText("Resolved", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Sources", exact: true }).click();
      await page.getByLabel("Search sources").fill("kitni copies");
      await expect(page.getByText("Answer from your sources")).toBeVisible();

      await page.getByRole("button", { name: /Sign out/i }).click();
      await expect(
        page.getByRole("button", { name: "Sign in with Google" }),
      ).toBeVisible();
      assert.equal(
        (await ctx.cookies()).some((c) => c.name === cookieName),
        false,
      );
      await page.reload();
      await expect(
        page.getByRole("button", { name: "Sign in with Google" }),
      ).toBeVisible();
      console.log(
        "Protected browser journey and sign-out passed with a synthetic session",
      );
    } finally {
      await browser.close();
    }
  } finally {
    proc.kill();
    await socket.stop();
    await db.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
