# MCP operator guide

The host decides which operation to request. lib/server/client.ts connects only to the configured server endpoint. lib/server/mcp.ts registers tools using mcp-handler and the TypeScript SDK. The SDK client uses the stateless HTTP compatibility path. A request must pass JWT verification and a fresh database membership check. No session map is required.

For a private local test use APP_MODE=protected, a working isolated database and Google sign-in. Set MCP_SERVER_URL to http://127.0.0.1:3000/api/mcp locally or the exact trusted HTTPS endpoint. Configure a private issuer identifier MCP_ISSUER, service audience MCP_AUDIENCE and an independent random MCP_SECRET of at least 32 bytes. The operator is the issuer. Use mint(subject,workspace) from lib/server/mcp.ts in a trusted server process, passing the result directly to connect(token). Default scope is read. Tokens expire after ten minutes. Never put credentials in a URL or log. No anonymous token minting endpoint exists.

For a manual Inspector session use the [official Inspector](https://modelcontextprotocol.io/docs/tools/inspector) on a trusted machine. Supply the short-lived token in the Authorization Bearer header via secure input. Use a server-side proxy without an untrusted Origin. The route rejects foreign browser origins. Connect over Streamable HTTP. List tools, list resources, read conflictlens://documents and request the review prompt. Call list_documents with offset 0. Use a returned version UUID as id for get_evidence, extract_claims and a different workspace's UUID as a negative check. Try get_conflict_history with a finding id, compare_documents and detect_conflicts with left and right UUIDs, search_documents with query, get_project_summary and generate_report. Tool failures return an error result. Outputs are bounded. The comparison tools preview findings without writing or using AI tokens.

Only read resolve tokens can discover resolve_conflict. It requires id, rev, choice, note and the exact single-use approval from the web session for status Resolved. Test changed notes, replay, expiry and viewer denial. Never grant the agent a write token.

Run npm run integration for automated HTTP checks using a randomly allocated local port. Manual Inspector and deployed verification remain separate. See [SDK documentation](https://ts.sdk.modelcontextprotocol.io/) and [Vercel MCP guide](https://vercel.com/docs/mcp/build).

## Local Inspector coverage

After building, npm run protected-test runs Inspector 2.20.0 against the isolated Next.js server. It checks tools/list, resources/list, prompts/list and get_evidence through tools/call. Only disposable test data is used. A temporary read-only token is passed over standard input. The CLI runs in a child process with natural shutdown to avoid a Windows Node 24.12 process exit issue. Use Node 24.22.1 or later within the 24.x line for the Inspector package's declared engine range. This suite does not verify a hosted endpoint.
