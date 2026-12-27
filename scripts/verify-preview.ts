import { strict as assert } from "node:assert";
import { sql } from "drizzle-orm";
import { apply, create, read, transaction, Denied } from "../lib/server/store";
import { retrieve } from "../lib/server/retrieve";
import { samples } from "../lib/fixtures";

async function verify() {
  if (!process.argv[2] || process.env.NEON_PROJECT_ID !== process.argv[2])
    throw Error("Preview project mismatch");
  const user = "synthetic-" + crypto.randomUUID();
  const rollback = new Error("End synthetic transaction");
  try {
    await transaction(async (tx) => {
      const ext = await tx.execute(
        sql`select extversion from pg_extension where extname='vector'`,
      );
      assert.equal(ext.rows.length, 1);
      await create(tx, user);
      await create(tx, user + "-other");
      await apply(tx, user, user, 0, {
        op: "compare",
        sources: [
          { name: "A", text: samples.A },
          { name: "B", text: samples.B },
        ],
      });
      const state = await read(tx, user, user);
      assert.equal(state.issues.length, 2);
      assert.ok((await retrieve(tx, user, user, "nuskhe")).length);
      await assert.rejects(read(tx, user + "-other", user), Denied);
      console.log(
        "pgvector",
        ext.rows[0].extversion,
        "comparison, search and isolation passed",
      );
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  }
  await transaction(async (tx) => {
    const remaining = await tx.execute(
      sql`select id from users where id in (${user}, ${user + "-other"})`,
    );
    assert.equal(remaining.rows.length, 0);
  });
  console.log("Rollback verified");
}
verify()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Preview verification failed", error.name, error.cause?.code);
    process.exit(1);
  });
