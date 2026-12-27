import { test, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { drizzle } from "drizzle-orm/pglite";
import { sql } from "drizzle-orm";
import { readFileSync } from "node:fs";
import { create, read, apply, Denied, Stale } from "../../lib/server/store";
import { retrieve } from "../../lib/server/retrieve";
import { samples } from "../../lib/fixtures";
test("migrate, seed, isolate, approve, delete and roll back", async () => {
  const db = new PGlite({ extensions: { vector } });
  for (let i = 0; i < 2; i++)
    for (const n of ["001", "002", "003"])
      await db.exec(readFileSync("drizzle/" + n + ".sql", "utf8"));
  const orm = drizzle(db);
  await expect(
    orm.transaction(async (t) => {
      await create(t, "rollback");
      throw Error("rollback");
    }),
  ).rejects.toThrow("rollback");
  expect((await db.query("select * from users")).rows).toHaveLength(0);
  await orm.transaction(async (t) => {
    for (let i = 0; i < 2; i++) {
      await create(t, "a");
      await apply(t, "a", "a", i, {
        op: "compare",
        sources: [
          { name: "a", text: samples.A },
          { name: "b", text: samples.B },
        ],
      });
    }
    await create(t, "b");
    expect((await retrieve(t, "a", "a", "nuskhe")).length).toBeGreaterThan(0);
    await expect(retrieve(t, "b", "a", "copies")).rejects.toThrow(Denied);
    await expect(read(t, "b", "a")).rejects.toThrow(Denied);
    await t.execute(sql`insert into memberships values('b','a','viewer')`);
    await expect(read(t, "b", "a", true)).rejects.toThrow(Denied);
    const s = await read(t, "a", "a");
    expect(s.issues).toHaveLength(2);
    expect(s.rev).toBe(1);
    const cmd = { op: "delete" as const, id: s.docs[0].id };
    await expect(apply(t, "a", "a", 1, cmd, false, "fake")).rejects.toThrow(
      Denied,
    );
    const result = await apply(t, "a", "a", 1, cmd, true);
    if (!("approval" in result)) throw Error();
    await apply(t, "a", "a", 1, cmd, false, result.approval);
    await expect(
      apply(t, "a", "a", 1, cmd, false, result.approval),
    ).rejects.toThrow(Stale);
    expect((await read(t, "a", "a")).issues).toHaveLength(0);
  });
  expect((await db.query("select * from versions")).rows).toHaveLength(1);
  expect((await db.query("select * from evidence")).rows).toHaveLength(0);
  await db.close();
}, 40000);
