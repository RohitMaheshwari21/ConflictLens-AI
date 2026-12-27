import { handlers, mode } from "@/lib/server/auth";
export const GET = (req: Parameters<typeof handlers.GET>[0]) =>
  mode() === "protected"
    ? handlers.GET(req)
    : new Response(null, { status: 404 });
export const POST = (req: Parameters<typeof handlers.POST>[0]) =>
  mode() === "protected"
    ? handlers.POST(req)
    : new Response(null, { status: 404 });
