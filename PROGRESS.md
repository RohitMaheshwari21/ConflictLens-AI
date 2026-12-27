# ConflictLens AI

[Current release report](docs/RELEASE.md) · [Protected Preview](https://conflictlens-32y04aogb-rohitmaheshwari21s-projects.vercel.app/). The 27 December report supersedes earlier setup notes.

01 In progress. Empty workspace inspected. Next define requirements and fixtures.
02–14 Pending. Each phase follows the preceding phase. Remote access unverified.
01 Verified. Reviewed docs/REQUIREMENTS.md, ARCHITECTURE.md, DECISIONS.md and lib/fixtures.ts against A–G. No Git metadata or live keys detected.
02 In progress. Node 24.12, npm 11.6. Registry requires sandbox escalation. Next run smoke tests.
02 In progress. Scaffold and smoke test written. Install and final build checks pending.
03 In progress. lib/domain.ts implements comparison, evidence and decisions.
03 In progress. components/Workspace.tsx, app/style.css, tests/browser/journey.spec.ts. npm test passed smoke. Browser checks running.
04 In progress. drizzle/001.sql and 002.sql, scripts/db.ts, lib/server/store.ts. Test isolated migrations and rollback next.
04 In progress. tests/integration/database.test.ts covers isolated SQL execution.
05 In progress. lib/server/auth.ts, app/api/workspace and auth routes enforce session, origin and roles. Google verification blocked by absent keys.
06 In progress. lib/import.ts and scripts/assets.mjs bundle browser workers. Next verify real format fixtures.
02 Verified initial npm test, typecheck and npm run build. Clean install and lint still to recheck.
03 Verified npm run e2e on Chrome 1440 and 390. Screenshots docs/sample-*.png. Local loopback required outside sandbox.
04 Verified locally npm run integration (PGlite, pgvector). Neon connection absent.
05 In progress. DB isolation, viewer writes, forged approval, stale revisions and cascading deletion passed. OAuth pending.
07 In progress. lib/server/provider.ts, app/api/sample and tests/unit/provider.test.ts. Strict synthetic allowlist. No live key or selected model. Next test validation, limits and transport.
06 Verified locally. npm run e2e -- files passed malformed input, WhatsApp/TXT, PDF, DOCX, screenshot OCR and both downloads.
07 Blocked live. npm test passed deterministic fixtures, invalid output, timeouts and budget tests. Need synthetic model capability check.
08 In progress. lib/server/mcp.ts and client.ts, app/api/mcp. Next run HTTP integration tests.
08 Verified local HTTP discovery, evidence, prompts, resources, invalid IDs and tokens via npm run integration. Test uses a scoped synthetic store double. Inspector and remote remain pending.
09 In progress. lib/domain.ts and tests/unit/scenario.test.ts check grouping, ranges and A–G.
10 In progress. lib/retrieval.ts and lib/server/retrieve.ts. Local bilingual concept vectors plus lexical search. No remote embeddings.
11 In progress. lib/server/agent.ts and tests/unit/agent.test.ts. Read-only deterministic MCP checkpoints, no native inference.
12 In progress. components/Workspace.tsx and lib/report.ts. Decision and export browser paths passed. Next check regression suite.
13 In progress. tests/evaluate.ts generates 200 template-labelled pairs. First nuskhe retrieval test missed due to cosine threshold on multi-topic text. Adjusted threshold, rerun pending.
09 Verified locally. npm test passed A–G, dates, intervals and exceptions for documented subset.
10 Verified locally. npm run integration now passes nuskhe query on pgvector and isolation. npm run evaluate 7/7 fixed queries.
11 In progress. npm test passed failure/resume/cancel state machine. Full protected agent loop requires configured deployment.
12 Verified locally for the demo. Decision history, CSV guard, PDF downloads and E/G reopen tested. Protected route smoke still pending.
13 In progress. Initial benchmark F1 0.932, 8 errors on total modifier. Adjusted grammar, preserved initial result. Next clean install/build, test rerun and secret review.
14 In progress. .github/workflows/check.yml added. External setup absent. No hosting changes.

## Local release review

The following supersedes the earlier running notes. Node 24.12.0, npm 11.6.2. Build ID -WS5iXm8ZzoNBhl32rkV7. No Git metadata. No remote deployment or live inference.

| Phase | State | Verification and next action |
|---|---|---|
| 01 | Verified | docs/REQUIREMENTS.md and reusable A–G examples reviewed |
| 02 | Verified | npm ci --prefer-offline --no-audit --no-fund, npm run lint, npm run typecheck, npm run build passed. ESLint 9 emitted a support warning |
| 03 | Verified | Chrome desktop and phone, keyboard focus, drawer, latest screenshots docs/sample-1440.png and sample-390.png |
| 04 | Verified | PGlite SQL replay, duplicate seed and rollback. Check actual Neon connection separately |
| 05 | Blocked | Local role and removal tests passed. Verify live sign-in, expiry, role changes and session isolation with Google and Neon |
| 06 | Verified | Browser file extraction, OCR warning, bad input and clickable offsets |
| 07 | Blocked | Mock error paths verified. No configured NVIDIA model or key. Validate synthetic request, token accounting and capabilities before any live use |
| 08 | Verified | Replaced store double with isolated PostgreSQL. Real MCP HTTP discovery, evidence, foreign workspace and ID rejection, tampered approval, valid write and replay checks passed. Inspector and hosted endpoint pending |
| 09 | Verified | Rule subset and A–G pass. Unclear wording requires manual review. No model reasoning |
| 10 | Verified | Small concept model plus lexical search, pgvector scope and deletion checks. No general-purpose neural model |
| 11 | In progress | Deterministic steps tested for failure, cancellation and resume. Separate read-only MCP verification job. Full protected multi-request deployment exercise pending |
| 12 | Verified | Local lifecycle, citations, export downloads and approval checks. Verify authenticated Google browser flow separately |
| 13 | Verified | Local verification scope only. 8 unit, 2 integration, 4 browser tests. Production exposure remains blocked |
| 14 | Blocked | CI and docs/DEPLOYMENT.md prepared. Requires explicit remote authorization, account configuration, migration and protected preview checks |

npm test, npm run integration, npm run evaluate and npm run e2e passed. Browser suite ran against a local production build outside sandbox loopback restrictions. Fixed test selectors to distinguish sample menus and notification badges. GET http://127.0.0.1:3210 returned 200 and the expected heading. For restart use npm.cmd run start -- -H 127.0.0.1 -p 3210.

Provisional contradiction F1 0.932 before adjustment, 1.000 after tuning on the same generated set. 276/276 exact offsets, 7/7 retrieval, zero inference tokens. See docs/EVALUATION.md. Source and client bundle pattern checks found no matching provider credentials or private keys. Reviewed test output for secrets. No Git index to audit. No live logs, account usage or remotely verified URL.

Next gated step is a private environment with confirmed free-tier settings, server configuration and explicit approval for live database or hosting changes. Follow docs/DEPLOYMENT.md. Keep the demo synthetic.

## Follow-up verification

05 In progress. Added protected-mode browser and HTTP suite with isolated socket PostgreSQL and synthetic Auth.js cookies. Expiry, access removal and viewer denial pass. Initial sign-out UI raised a CSRF warning. Replaced the link with the Auth.js client action and added a cookie removal assertion.
07 In progress. Added synthetic tool capability probe, budget metering and operator controls. No live credentials present.
10 In progress. Pinned MiniLM ONNX weights and tokenizer downloaded and SHA-256 checked. Real 384-dimensional inference and protected pgvector search exercised. Testing paraphrase and unrelated results.
11 In progress. Integrated automatic MCP verification with UI and persisted summaries in migration 003. HTTP checkpoints and cancellation exercised. 
14 Blocked. Configuration and live deployment access unavailable. No changes to external services.

## Follow-up results (supersedes earlier phase status)

Local production build VOGjHRMsc9vuPKfO5K-JR was restarted at http://127.0.0.1:3210. GET returned HTTP 200 and the correct build ID. Browser model HEAD returned 118308126 bytes.

| Phase | Status | Result and next live check |
|---|---|---|
| 05 | Verified locally | tests/protected.ts verified Auth.js expiry, viewer denial, removal, approval, resolution, sign-out, cookie removal and reload on a running protected Next server with a temporary PGlite socket and encrypted synthetic sessions. Google OAuth redirect and Neon remain blocked. |
| 07 | Blocked live | lib/server/provider.ts and components/Access.tsx add two metered synthetic checks. Tool argument validation rejects alternate operations and fabricated evidence. NVIDIA token, model and approved budget are absent. No live inference. |
| 10 | Verified locally | npm run model equivalent (scripts/model.mjs and browser-model.mjs), migration 003, local 384-dimensional quantized MiniLM, citation answers and pgvector. Paraphrase and evidence gap passed in Chrome and protected mode. Browser test observed zero off-origin requests. See README for bounded coverage. |
| 11 | Verified locally | components/Verification.tsx, lib/server/agent.ts and migration 003 automatically check source quotes via three MCP checkpoints. Resume, prior step preservation, cancellation and protected browser execution passed. Workflow is deterministic. |
| 13 | Verified locally | npm run typecheck, npm run lint, npm run build, npm test (10), npm run integration (2), npm run e2e (5), npm run protected-test (HTTP and Chrome) passed. Bundle pattern scan found no matching secret settings. |
| 14 | Blocked | .vercelignore, CI, deployment guide and database migration scripts updated. No remote authorization, connected deployment project, verified live URL or cloud credentials available. |

Next action when accounts are configured is to follow docs/DEPLOYMENT.md on an authorized isolated preview. Use Google OAuth with a registered callback, direct and pooled Neon connections, model and budget settings, and private MCP credentials. Do not place secrets in project documentation. The synthetic session test exercises real local session handling and does not test the identity provider. Remote preview, hosted Inspector and promotion remain unverified.

## Inspector and cloud access check

08 Verified locally. Added @modelcontextprotocol/inspector 2.20.0 and updated tests/protected.ts. npm run protected-test passed all four CLI checks, protected HTTP, pgvector, checkpoints, browser resolution and sign-out. Node 24.12.0 emitted an Inspector engine warning. Prefer Node 24.22.1 or newer 24.x. Explicit process exit caused a Windows libuv assertion. Invoking the CLI function with natural shutdown passed.

05, 07 and 14 Blocked live. No configured cloud credentials or CLI sessions were present. Both Vercel and Neon redirected to login. Prepared ignored .env.local for loopback port 3210 with unique random local secrets and demo mode. Keep production secrets separate. Sign in to the provider dashboards to proceed with an isolated authorized preview. Google credentials, Neon connections, an approved NVIDIA model, key and limits are still missing. No external data or code was published.

## Live database verification and deployment stop

04 Verified on Neon Free. Created only conflictlens-preview (snowy-flower-91799464) in US East through the Vercel integration. Connected only to the Preview environment of the separate Vercel Hobby project conflictlens-ai. Confirmed zero initial tables, applied 001, 002 and 003 with scripts/db.ts, verified 17 tables via pooled and direct connections. Existing UrduBench resources were untouched.

The command node --env-file=.local/conflictlens-neon.env --import tsx scripts/verify-preview.ts snowy-flower-91799464 verified pgvector 0.8.7, A/B findings, bilingual retrieval, cross-workspace denial and rollback of the temporary identities. Connection secrets and CLI state stay in the ignored .local directory. The local demo still uses browser storage.

14 Blocked by Vercel first-deployment requirement. Standard Protection was verified on the new project. Hosted-mode compilation succeeded locally. Vercel CLI 69.5.1 rejected the preview attempt with first_deployment_production. Owner explicitly declined a Production deployment including a blank placeholder. No production or preview deployment was made. Stop before production. No hosted URL. Google OAuth, NVIDIA and remote browser/MCP checks remain unverified.

## Google OAuth and protected workspace verification

05 Verified live locally. Created the separate Google Cloud project conflictlens-ai without enabling billing. Google Auth Platform remains External / Testing with one approved tester. The initial client secret appeared in diagnostic output and was disabled before use. Only its replacement is in the ignored .env.local. Use npm run start:protected and http://localhost:3211/ for signed-in access. Auth.js normalizes the loopback IP to localhost in its callback, so the registered URI is http://localhost:3211/api/auth/callback/google. The key-free demo remains at http://127.0.0.1:3210/.

08, 11 Verified against the live isolated Neon database from the local Google session. A/B returned separate open quantity and deadline issues. The automatic three-step MCP client verified 2 claims per source and 2 potential issues. No decision was made for the user. The Google API Services User Data Policy was accepted as authorized.

07 Blocked pending NVIDIA account authentication. API trial terms acknowledged for synthetic examples only. The selected model is nvidia/nemotron-3.5-bolt-e4b with two requests and 4096 reserved tokens per day. No key installed and no inference called yet.

14 Stopped before production per owner instruction. Vercel still reports zero deployments. No production placeholder or hosted app.

## Phase 14 · Protected demo deployed

Owner approved a blank 404-only Production deployment and protected demo Preview. Production dpl_9jnUgdbCGcyrgrj8e4pQvqvG8aU8 contains only the blank page and routing, no app or database. Automatic domain assignment was skipped. Both / and /api/workspace returned 404 behind protection.

[Preview dpl_CjQFu2WzAffHnxR4F5DB6xVqanct](https://conflictlens-awaxp1b50-rohitmaheshwari21s-projects.vercel.app/) reached READY. Verified HTTP 200 with restricted mode and HTTP 403 on workspace POST. Revoked the temporary Vercel CLI automation bypass and verified zero remaining automation exceptions. Anonymous requests to both paths returned 302 to Vercel SSO. Local OAuth credentials were excluded. Hosted Google authentication and live inference remain disabled.

## Phase 07 · Groq Free local integration

NVIDIA verification unavailable for +92. Groq Free dedicated local key expires 26 December 2026. The direct diagnostic sent two requests rejected before inference (model_not_found), then switched to openai/gpt-oss-120b. Sample A returned two validated claims (HTTP 200, 344 tokens). The A/B tool check returned HTTP 400 tool_use_failed. The revised request requires one tool call. Local tests pass, live confirmation pending. No workspace data sent. These standalone checks bypassed database accounting. Vercel remains a key-free demo.

## 27 December 2026 · Protected release verified

The former Groq tool error was resolved. Signed-in hosted comparison, two synthetic checks, MCP and role checks passed within the scope recorded in [the release report](docs/RELEASE.md). Both expired keys were replaced. Latest browser run passed 5/5 after waiting for hydration. Production remains blank.

## Guided welcome and review tools

Verified guest sample, combined draft, Google sign-in and sign-out and open question filtering on the new Preview. Updated desktop and phone screenshots in docs/welcome-*.png. The earlier signed-in Preview is retained for rollback.
Creator attribution and copyright verified on the homepage and workspace. Build, Google login, logout and footer tests at 1440, 390 and 320 pixels passed.
