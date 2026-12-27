import { readFileSync } from "node:fs";
import { Pool } from "pg";
import { transaction, create, read, apply } from "../lib/server/store";
import { samples } from "../lib/fixtures";
async function main() {
  if (process.argv[2] === "seed") {
    await transaction(async (t) => {
      const u = "synthetic";
      await create(t, u);
      await apply(t, u, u, (await read(t, u, u)).rev, {
        op: "compare",
        sources: [
          { name: "A", text: samples.A },
          { name: "B", text: samples.B },
        ],
      });
    });
  } else {
    if (!process.env.DATABASE_URL_UNPOOLED)
      throw Error("Set direct connection");
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL_UNPOOLED,
    });
    try {
      await pool.query(
        "begin;" +
          ["001", "002", "003"]
            .map((n) => readFileSync("drizzle/" + n + ".sql", "utf8"))
            .join("\n") +
          "commit;",
      );
    } finally {
      await pool.end();
    }
  }
}
main()
  .then(() => process.exit(0))
  .catch(() => {
    console.error(
      "Database operation failed. Check configuration, permissions and pgvector.",
    );
    process.exit(1);
  });
