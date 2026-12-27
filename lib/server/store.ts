import { encode, version as semanticModel } from "./embedding";
import { model, vectorize } from "../retrieval";
import { sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  action,
  change,
  empty,
  extract,
  hash,
  type State,
  type Action,
} from "../domain";
export type Tx = {
  execute: (q: SQL) => Promise<{ rows: Record<string, unknown>[] }>;
};
let pool: Pool | undefined;
export function transaction<T>(f: (tx: Tx) => Promise<T>) {
  if (!process.env.DATABASE_URL) throw Error("Configuration");
  pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 5000,
  });
  return drizzle(pool).transaction(f);
}
export class Denied extends Error {}
export class Stale extends Error {}
export async function create(t: Tx, user: string, w = user) {
  await t.execute(
    sql`insert into users values(${user}) on conflict do nothing`,
  );
  await t.execute(
    sql`insert into accounts values('google',${user},${user}) on conflict do nothing`,
  );
  await t.execute(
    sql`insert into workspaces values(${w},${JSON.stringify(empty())}::jsonb) on conflict do nothing`,
  );
  if (w !== user) throw new Denied();
  await t.execute(
    sql`insert into memberships values(${user},${w},'owner') on conflict do nothing`,
  );
}
export async function access(
  t: Tx,
  user: string,
  w: string,
  write = false,
  owner = false,
) {
  const role = (
    await t.execute(
      sql`select role from memberships where user_id=${user} and workspace=${w} for share`,
    )
  ).rows[0]?.role;
  if (
    typeof role !== "string" ||
    (write && role === "viewer") ||
    (owner && role !== "owner")
  )
    throw new Denied();
  return role;
}
export async function read(
  t: Tx,
  user: string,
  w: string,
  write = false,
  owner = false,
) {
  await access(t, user, w, write, owner);
  const row = (
    await t.execute(
      sql`select state from workspaces where id=${w} ${write ? sql`for update` : sql``}`,
    )
  ).rows[0];
  return row.state as State;
}
async function persist(t: Tx, w: string, before: State, s: State) {
  if (before.rev === s.rev) return;
  if (JSON.stringify(s).length > 900000) throw Error("Capacity");
  await t.execute(
    sql`update workspaces set state=${JSON.stringify(s)}::jsonb where id=${w}`,
  );
  for (const d of before.docs.filter(
    (x) => !s.docs.some((y) => y.id === x.id),
  )) {
    await t.execute(
      sql`delete from versions where workspace=${w} and id=${d.id}`,
    );
    if (!s.docs.some((y) => y.name === d.name))
      await t.execute(
        sql`delete from documents where workspace=${w} and name=${d.name}`,
      );
    await t.execute(sql`delete from ai_cache where workspace=${w}`);
    await t.execute(sql`delete from runs where workspace=${w}`);
  }
  for (const d of s.docs.filter(
    (x) => !before.docs.some((y) => y.id === x.id),
  )) {
    await t.execute(
      sql`insert into documents values(${w},${d.name}) on conflict do nothing`,
    );
    await t.execute(
      sql`insert into versions values(${w},${d.name},${d.id},${d.hash},${d.text})`,
    );
    await t.execute(
      sql`update chunks set embedding=null,model=null,semantic_embedding=null,semantic_model=null where workspace=${w} and version in (select id from versions where workspace=${w} and name=${d.name})`,
    );
    const lines = d.text.split("\n");
    if (lines.length > 500) throw Error("Too many paragraphs");
    const vectors = await encode(lines.slice(0, 12));
    const chunks = lines.map((body, index) => ({
      neural: body.trim() ? vectors?.[index] : null,
      body,
      embedding: body.trim() ? vectorize(body) : null,
    }));
    await t.execute(
      sql`insert into chunks(workspace,version,ordinal,body,embedding,model,semantic_embedding,semantic_model) select ${w},${d.id},n,c->>'body',(c->>'embedding')::vector,${model},(c->>'neural')::vector,${semanticModel} from jsonb_array_elements(${JSON.stringify(chunks)}::jsonb) with ordinality as v(c,n)`,
    );
    await t.execute(
      sql`insert into claims select ${w},${d.id},n,c from jsonb_array_elements(${JSON.stringify(extract(d))}::jsonb) with ordinality as v(c,n)`,
    );
  }
  await t.execute(sql`delete from findings where workspace=${w}`);
  await t.execute(sql`delete from notifications where workspace=${w}`);
  for (const i of s.issues) {
    await t.execute(sql`insert into findings values(${w},${i.id},${i.status})`);
    await t.execute(
      sql`insert into evidence values(${w},${i.id},${i.left.version},${i.left.quote}),(${w},${i.id},${i.right.version},${i.right.quote})`,
    );
    await t.execute(
      sql`insert into decisions select ${w},${i.id},n,c from jsonb_array_elements(${JSON.stringify(i.history)}::jsonb) with ordinality as v(c,n)`,
    );
    if (["Open", "Reopened"].includes(i.status))
      await t.execute(
        sql`insert into notifications values(${w},${i.left.property + " " + i.status})`,
      );
  }
  const id = s.runs.at(-1);
  if (id)
    await t.execute(
      sql`insert into runs(workspace,id,status) values(${w},${id},'succeeded') on conflict do nothing`,
    );
}
export async function apply(
  t: Tx,
  user: string,
  w: string,
  rev: number,
  input: Action,
  approve = false,
  token?: string,
) {
  const cmd = action.parse(input);
  const current = await read(t, user, w, true, cmd.op === "delete");
  if (current.rev !== rev) throw new Stale();
  if (cmd.op !== "compare") {
    const digest = await hash(JSON.stringify([user, w, rev, cmd]));
    if (approve) {
      const approval = crypto.randomUUID();
      await t.execute(
        sql`insert into approvals values(${w},${approval},${user},${digest},now()+interval '3 minutes')`,
      );
      return { approval };
    }
    if (
      !token ||
      !(
        await t.execute(
          sql`delete from approvals where workspace=${w} and id=${token} and user_id=${user} and digest=${digest} and expires>now() returning id`,
        )
      ).rows.length
    )
      throw new Denied();
  }
  const next = await change(current, cmd, user);
  await persist(t, w, current, next);
  return next;
}
