import { samples } from "@/lib/fixtures";
import { agent } from "@/lib/server/agent";
import { retrieve } from "@/lib/server/retrieve";
import { auth, mode } from "@/lib/server/auth";
import {
  read,
  apply,
  access,
  transaction,
  Denied,
  Stale,
} from "@/lib/server/store";
import { bounded } from "@/lib/server/body";
import { action } from "@/lib/domain";
import { sql } from "drizzle-orm";
import { z } from "zod";
export async function POST(req: Request) {
  try {
    if (mode() !== "protected") throw new Denied();
    const user = (await auth())?.user?.id;
    if (!user)
      return Response.json({ error: "SESSION_REQUIRED" }, { status: 401 });
    if (
      req.headers.get("origin") !== new URL(process.env.AUTH_URL!).origin ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      throw new Denied();
    const input = JSON.parse(await bounded(req));
    const { workspace: w, op } = z
      .object({
        workspace: z.string().max(120),
        op: z.enum(["read", "approve", "apply", "member", "search", "agent"]),
      })
      .parse(input);
    if (op === "agent") {
      const { left, right, operation } = z
        .object({
          left: z.string().uuid(),
          right: z.string().uuid(),
          operation: z.enum(["start", "resume", "cancel"]),
        })
        .parse(input);
      return Response.json(await agent(user, w, left, right, operation));
    }
    return Response.json(
      await transaction(async (t) => {
        if (op === "search")
          return retrieve(
            t,
            user,
            w,
            z.string().trim().min(1).max(200).parse(input.query),
          );
        if (op === "read") return read(t, user, w);
        if (op === "member") {
          await access(t, user, w, true, true);
          const { account, role } = z
            .object({
              account: z.string().min(1).max(120),
              role: z.enum(["editor", "viewer", "remove"]),
            })
            .parse(input);
          if (account === user) throw new Denied();
          if (role === "remove")
            await t.execute(
              sql`delete from memberships where workspace=${w} and user_id=${account}`,
            );
          else
            await t.execute(
              sql`insert into memberships values(${account},${w},${role}) on conflict(user_id,workspace) do update set role=excluded.role`,
            );
          return { ok: true };
        }
        const { cmd, rev, approval } = z
          .object({
            cmd: action,
            rev: z.number().int(),
            approval: z.string().uuid().optional(),
          })
          .parse(input);
        if (op === "approve" && cmd.op === "compare") throw new Denied();
        if (
          process.env.VERCEL &&
          cmd.op === "compare" &&
          cmd.sources.some(
            (s) => !Object.values<string>(samples).includes(s.text),
          )
        )
          throw new Denied();
        return apply(t, user, w, rev, cmd, op === "approve", approval);
      }),
    );
  } catch (e) {
    const [status, error] =
      e instanceof Denied
        ? [403, "FORBIDDEN"]
        : e instanceof Stale
          ? [409, "STALE"]
          : e instanceof RangeError
            ? [413, "TOO_LARGE"]
            : [400, "INVALID_REQUEST"];
    return Response.json({ error }, { status });
  }
}
