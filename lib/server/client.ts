import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
export async function connect(token: string) {
  const url = new URL(process.env.MCP_SERVER_URL!);
  if (
    url.pathname !== "/api/mcp" ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    (url.protocol !== "https:" && url.hostname !== "127.0.0.1")
  )
    throw Error("Invalid MCP configuration");
  const client = new Client({ name: "conflictlens-client", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(url, {
      requestInit: {
        headers: { Authorization: "Bearer " + token },
        redirect: "error",
      },
      fetch: async (u, opts) => {
        // Keep preview MCP traffic inside the authenticated server process.
        if (process.env.VERCEL_ENV === "preview") {
          const { endpoint } = await import("./mcp");
          const request = new Request(u, opts);
          if (request.method !== "POST")
            return new Response(null, { status: 405 });
          return endpoint(request);
        }
        return fetch(u, {
          ...opts,
          signal: AbortSignal.timeout(7000),
          redirect: "error",
        });
      },
    }),
  );
  return client;
}
