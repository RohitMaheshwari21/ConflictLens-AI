import { endpoint } from "@/lib/server/mcp";
import { mode } from "@/lib/server/auth";
export const POST = (req: Request) =>
  mode() === "protected" ? endpoint(req) : new Response(null, { status: 403 });
