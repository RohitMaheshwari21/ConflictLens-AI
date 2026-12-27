import { sql } from "drizzle-orm";
import { z } from "zod";
import { hash } from "../domain";
import { connect } from "./client";
import { mint } from "./mcp";
import { read, transaction } from "./store";
export const steps = [
  "extract_claims",
  "extract_claims",
  "detect_conflicts",
] as const;
type Job = {
  step: number;
  status: "queued" | "running" | "succeeded" | "failed" | "cancelled";
};
export async function advance(
  job: Job,
  invoke: (index: number) => Promise<void>,
  cancel = false,
): Promise<Job> {
  if (job.status === "succeeded" || job.status === "cancelled") return job;
  if (cancel) return { ...job, status: "cancelled" };
  try {
    await invoke(job.step);
    return {
      step: job.step + 1,
      status: job.step === 2 ? "succeeded" : "running",
    };
  } catch {
    return { ...job, status: "failed" };
  }
}
const quote = z.object({
  version: z.string().uuid(),
  quote: z.string().min(1),
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
});
export async function agent(
  u: string,
  w: string,
  left: string,
  right: string,
  operation: "start" | "resume" | "cancel",
  db = transaction,
) {
  const id = await hash(JSON.stringify(["agent-v2", left, right]));
  const { job, docs } = await db(async (t) => {
    const s = await read(t, u, w, true);
    const docs = [left, right].map((x) => s.docs.find((d) => d.id === x));
    if (!docs[0] || !docs[1]) throw Error();
    await t.execute(
      sql`insert into runs(workspace,id,status,summary) values(${w},${id},'queued',${JSON.stringify({ left, right })}::jsonb) on conflict do nothing`,
    );
    const job = (
      await t.execute(
        sql`select step,status,summary from runs where workspace=${w} and id=${id}`,
      )
    ).rows[0] as Job & { summary: Record<string, unknown> };
    return { job, docs };
  });
  if (
    operation === "start" ||
    job.status === "succeeded" ||
    job.status === "cancelled"
  )
    return { id, ...job };
  const summary = { ...job.summary };
  const next = await advance(
    job,
    async (index) => {
      const client = await connect(await mint(u, w));
      try {
        const name = steps[index];
        if (
          !name ||
          !(await client.listTools()).tools.some((t) => t.name === name)
        )
          throw Error();
        const result = await client.callTool({
          name,
          arguments:
            index === 2 ? { left, right } : { id: index ? right : left },
        });
        if (result.isError) throw Error();
        const raw = JSON.parse(
          z
            .array(
              z.object({
                type: z.literal("text"),
                text: z.string().max(90000),
              }),
            )
            .length(1)
            .parse(result.content)[0].text,
        );
        function check(c: z.infer<typeof quote>, side: number) {
          const d = docs[side];
          if (
            !d ||
            c.version !== d.id ||
            c.end > d.text.length ||
            d.text.slice(c.start, c.end) !== c.quote
          )
            throw Error();
        }
        if (index === 2) {
          const issues = z
            .array(z.object({ left: quote, right: quote }))
            .max(100)
            .parse(raw);
          for (const issue of issues) {
            check(issue.left, 0);
            check(issue.right, 1);
          }
          summary.findings = issues.length;
        } else {
          const claims = z.array(quote).max(100).parse(raw);
          for (const c of claims) check(c, index);
          summary[index ? "rightClaims" : "leftClaims"] = claims.length;
        }
      } finally {
        await client.close();
      }
    },
    operation === "cancel",
  );
  return db(async (t) => {
    await read(t, u, w, true);
    const row = await t.execute(
      sql`update runs set step=${next.step},status=${next.status},summary=${JSON.stringify(summary)}::jsonb where workspace=${w} and id=${id} and step=${job.step} and status=${job.status} returning id`,
    );
    if (!row.rows.length) throw Error();
    return { id, ...next, summary };
  });
}
