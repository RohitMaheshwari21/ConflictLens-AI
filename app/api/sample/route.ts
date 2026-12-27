import { mode, auth } from "@/lib/server/auth";
import { sampleProvider } from "@/lib/server/provider";
import { bounded } from "@/lib/server/body";
import { z } from "zod";
export async function POST(req: Request) {
  if (
    mode() !== "protected" ||
    req.headers.get("origin") !== new URL(process.env.AUTH_URL!).origin
  )
    return new Response(null, { status: 403 });
  const user = (await auth())?.user?.id;
  if (!user) return new Response(null, { status: 401 });
  try {
    const { id, workspace } = z
      .object({
        id: z.enum(["A", "B", "C", "D", "E", "F", "capability"]),
        workspace: z.string(),
      })
      .strict()
      .parse(JSON.parse(await bounded(req, 512)));
    const provider = sampleProvider(user, workspace);
    return Response.json(
      id === "capability"
        ? await provider.capability()
        : await provider.claims(id),
    );
  } catch {
    return Response.json(
      { error: "SAMPLE_UNAVAILABLE", fallback: "Use local rules" },
      { status: 503 },
    );
  }
}
