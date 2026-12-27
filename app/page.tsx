import { existsSync } from "node:fs";
import Link from "next/link";
import Welcome from "@/components/Welcome";
import Workspace from "@/components/Workspace";
import { auth, mode, signIn } from "@/lib/server/auth";
import { access, create, transaction } from "@/lib/server/store";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ workspace?: string; welcome?: string }>;
}) {
  if (mode() === "demo" && (await searchParams).welcome === "1")
    return <Welcome />;
  if (mode() === "demo")
    return (
      <Workspace
        restricted={!!process.env.VERCEL}
        browserModel={
          !process.env.VERCEL &&
          existsSync(
            "public/workers/models/multilingual/onnx/model_quantized.onnx",
          )
        }
      />
    );
  if (mode() !== "protected")
    return <main>Protected mode is missing configuration.</main>;
  const user = (await auth())?.user?.id;
  if (!user)
    return (
      <Welcome
        login={async () => {
          "use server";
          await signIn("google");
        }}
      />
    );
  if ((await searchParams).welcome === "1") return <Welcome />;
  const w = (await searchParams).workspace ?? user;
  const role = await transaction(async (t) => {
    await create(t, user);
    return access(t, user, w);
  }).catch(() => null);
  return role ? (
    <Workspace
      restricted={!!process.env.VERCEL}
      key={user + ":" + w}
      account={user}
      workspace={w}
      role={role}
      verification={
        !!(
          process.env.MCP_SECRET &&
          process.env.MCP_SERVER_URL &&
          process.env.MCP_ISSUER &&
          process.env.MCP_AUDIENCE
        )
      }
      canProbe={
        !!(
          (process.env.AI_PROVIDER === "groq"
            ? process.env.GROQ_API_KEY
            : process.env.NVIDIA_API_KEY && process.env.NVIDIA_MODEL) &&
          process.env.MAX_DAILY_ANALYSES &&
          process.env.MAX_DAILY_AI_TOKENS
        )
      }
    />
  ) : (
    <main>
      Workspace unavailable. <Link href="/">Return home</Link>
    </main>
  );
}
