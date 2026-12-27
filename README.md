# ConflictLens AI

[![Synthetic verification](https://github.com/RohitMaheshwari21/ConflictLens-AI/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/RohitMaheshwari21/ConflictLens-AI/actions/workflows/check.yml)

**[Open the protected Vercel preview](https://conflictlens-32y04aogb-rohitmaheshwari21s-projects.vercel.app/)** · [Try it locally](#quick-start) · [Mobile view](docs/welcome-390.png) · [Release checks](docs/RELEASE.md)

ConflictLens helps students and teams spot conflicting instructions in English and Roman Urdu. Compare a brief with a follow-up message, check the original wording, then draft a question or record a decision.

**Preview access.** Vercel requires authorization before the app opens. Once inside, choose **Try a sample** without signing in to Google. The saved online workspace is limited to approved Google testers. If you do not have preview access, the local demo needs no account, database or API key.

![ConflictLens homepage comparing a Friday deadline in a brief with Wednesday in a team message](docs/welcome-1440.png)

## An example review

The project notice asks for “exactly three printed FYP copies” by 20 December. A later class message says “exactly 2 hard copies” and gives 22 December.

| Detail | Project notice | Class message | Question to ask |
| --- | --- | --- | --- |
| Copies | 3 | 2 | Should I submit two copies or three? |
| Deadline | 20 December 2026 | 22 December 2026 | Which deadline should I follow? |

Select **See exact wording changes** to see added and removed words. **Draft one message** combines unresolved questions into editable text. You decide whether to send it. When new evidence changes a resolved instruction, the issue can reopen with its decision history intact.

## Quick start

Use Node.js 24 and npm 11. On Windows PowerShell, use `npm.cmd` if script execution is restricted.

```sh
git clone https://github.com/RohitMaheshwari21/ConflictLens-AI.git
cd ConflictLens-AI
npm ci
npm run dev -- -H 127.0.0.1
```

Open the [local workspace](http://127.0.0.1:3000/) or the [guided introduction](http://127.0.0.1:3000/?welcome=1). Keep the same browser profile, hostname and port to return to your local reviews. Installation prepares the PDF and OCR workers automatically. Use fictional data only.

| Mode | Where reviews are stored | Available inputs |
| --- | --- | --- |
| Local demo | Browser storage | Pasted text, TXT, exported chat, PDF, DOCX, PNG and JPEG |
| Preview practice | Browser storage on that deployment | Built-in examples |
| Signed-in preview | Isolated Neon PostgreSQL workspace | Built-in examples with membership controls, saved decisions and MCP verification |

## How the app works

1. Browser workers extract text from local files. The comparison engine uses rules to identify supported dates, quantities and delivery requirements.
2. Each finding points to the original source version and exact excerpt. Keyword search and optional multilingual embeddings help retrieve relevant passages.
3. Reviewers can resolve, dismiss or revisit findings and export decisions as CSV or PDF. The app never selects the authoritative instruction for them.

The interface uses Next.js, React and TypeScript. Auth.js handles Google sign-in. The protected server uses Drizzle, PostgreSQL and pgvector. The Model Context Protocol (MCP) check verifies both sets of claims and the conflict evidence. Optional Groq checks are separate from comparison and receive only the two fictional samples.

## Five-minute walkthrough

1. Choose **Load sample** and **Compare sources**. Inspect the copy count and deadline separately. Select a quote to highlight its exact passage.
2. Open **Review decision** and copy a clarification draft. Sending it is your choice. No message is sent automatically.
3. Select **E · Revision** in the second Examples menu and compare again. For both issues choose the second instruction, enter a fictional confirmation and resolve.
4. Select **G · Four copies** for the second source and compare twice. Open Decisions. Only the count reopens and the earlier decision remains accessible.
5. Try **Sources**, search for copies or nuskhe, then export the Decisions report. Owners can remove a version in Sources. Clear only resets the editors.
6. C tests a different audience, D an additional PDF requirement and F an instruction embedded in untrusted text.

[Desktop screenshot](docs/sample-1440.png) · [Phone screenshot](docs/sample-390.png) · [Progress](PROGRESS.md)

## Boundaries and known limits

- TXT (including exported WhatsApp), text PDF up to ten pages, DOCX, PNG and JPEG are parsed in the browser. Limit each file to 5 MB and each extracted string to 20,000 characters. Check OCR manually. Manual edits discard PDF page mapping. Relative tomorrow or kal needs a message date.
- Names group versions. Default editor names are reused. Use one requirement context per comparison. The rule engine handles common English quantities, ranges, full month dates, ISO dates, simple Section identifiers and some Roman Urdu patterns. It can miss negation, other languages, dates, exceptions, authority or multiple instructions on one line. A warning is a review prompt. The tool cannot select the client's intended instruction.
- Search returns cited passages or a gap. Date and quantity questions have a short answer with clickable citations. The default uses a small bilingual vocabulary. The optional MiniLM model provides local semantic matching. No generative chat is active. PDF export uses standard fonts for Latin text.
- This is a synthetic pilot. Keep real client data out of the prototype. Browser demo storage has no identity separation. Use separate browser profiles. Hosted Vercel demo restricts editors to samples. Protected routes fail closed in demo.
- Protected mode uses server-side data and Google Auth.js. Owners manage members through Workspace access. Configured MCP verification runs automatically after comparing. Synthetic model probes are separate and cannot execute tools. See [API](docs/API.md).

## Optional multilingual search

Run `npm.cmd run model` once before starting the server. This downloads the pinned [Xenova multilingual MiniLM ONNX model](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) and tokenizer (about 135 MB). The script checks the two large file digests and copies local browser assets. No user data is part of installation.

In the local demo, compare sources, open **Sources** and check **Use multilingual search on this device**. First use loads the model and WASM runtime from this machine. It ranks up to 48 nonempty paragraphs from recent sources plus keyword matches. Protected mode uses a separate server-side model with pgvector when enabled. It embeds the first 12 paragraphs of each new version. Neural input is truncated to 512 characters per paragraph. Keyword search covers the remaining text. Both modes fall back to keyword and concept search if the model is unavailable. Weights are excluded from Git and Vercel uploads.

For example, compare “The customer can cancel their subscription at any time” with “The final report is due Monday”. Search for “How do I terminate my membership?” and follow the matching citation.

## Configuration

For optional integrations, start from [the example settings](.env.example) and use an ignored `.env.local` for the web app. Keep secrets outside Git. Set environment variables separately for CLI database commands. Defaults need no values. Never share credentials in chat.

| Setting | Purpose |
|---|---|
| LOCAL_EMBEDDINGS | Set to 1 to index protected sources with local MiniLM when its files are installed |
| APP_MODE | demo by default, protected only after configuration |
| DATABASE_URL / DATABASE_URL_UNPOOLED | pooled TLS runtime and direct migration connections |
| AUTH_URL | exact trusted application origin |
| AUTH_SECRET | independent random secret at least 32 bytes |
| AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET | OAuth web app credentials. Register AUTH_URL followed by /api/auth/callback/google |
| AI_PROVIDER | groq or nvidia. Only the selected provider receives fictional samples. |
| GROQ_API_KEY / GROQ_MODEL | Server-only key and openai/gpt-oss-120b. Restricted to fictional A and B. |
| NVIDIA_API_KEY / NVIDIA_MODEL | optional server-only synthetic probe |
| MAX_DAILY_ANALYSES / MAX_DAILY_AI_TOKENS | positive finite global limits. Live probes disabled if unset. Three attempts per user per database day |
| MCP_SERVER_URL / MCP_ISSUER / MCP_AUDIENCE / MCP_SECRET | exact MCP endpoint, private issuer, audience and independent signing key |

## Verification

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run integration
npm.cmd run evaluate
npm.cmd run build
npm.cmd run e2e
npm.cmd run protected-test
```

Use Chrome on Windows. On Linux install Playwright Chromium via npx playwright install --with-deps chromium. Tests use an isolated database and localhost ports. If the browser suite cannot start, check port 3272 and loopback permission. If workers are missing run npm run postinstall. For stale edits reload and review the latest state. For OAuth failures check exact callback origin and mode. For unavailable AI check caps and credentials privately, continue local review and avoid repeated requests.

## Operations

[Requirements](docs/REQUIREMENTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE_DESIGN.md) · [MCP](docs/MCP.md) · [Evaluation](docs/EVALUATION.md) · [Deployment checklist](docs/DEPLOYMENT.md)


### Separate local sign-in server

Keep the local demo on port 3210. For a second protected instance, register the web client callback `http://localhost:3211/api/auth/callback/google` and set AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET in .env.local. Run npm run build before starting either instance. Then use npm run start:protected for the second server. It loads the ignored preview database configuration if present, uses an independent browser origin and serves only on loopback. Google sign-in creates a personal workspace in that database. Use fictional content.

For the optional Groq or NVIDIA checks, use the two explicit buttons in Workspace access only after verifying the selected free model and account terms. Leave the key empty to keep requests disabled. The recommended initial caps for the two synthetic checks are 2 requests and 4096 reserved tokens per database day. The local demo never uses the key.


## Project resources

- [API and workspace permissions](docs/API.md) · [Design decisions](docs/DECISIONS.md)
- [Automated checks](https://github.com/RohitMaheshwari21/ConflictLens-AI/actions) · [Contributing](CONTRIBUTING.md) · [Report a bug](https://github.com/RohitMaheshwari21/ConflictLens-AI/issues/new/choose)

Created by **[Rohit Maheshwari](https://github.com/RohitMaheshwari21)**

© 2026 ConflictLens AI. All rights reserved.
