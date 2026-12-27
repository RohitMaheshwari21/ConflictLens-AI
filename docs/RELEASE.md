# ConflictLens AI release check · 27 December 2026

[Open the signed-in Preview](https://conflictlens-32y04aogb-rohitmaheshwari21s-projects.vercel.app/) with the authorized Vercel account. Try **Quick tour** or **Try a sample** and **Compare sources** without Google. Practice stays in this browser on the current deployment. Use **Sign in with Google** with the registered tester for a separate persistent workspace. **Continue review** filters the unfinished decisions. **Draft one message** combines open questions into editable text. Nothing is sent automatically. The workspace shows two potential discrepancies, one involving the copy count and one involving the deadline. Review the exact quotes before making a decision.

| Phases | Verified scope |
| --- | --- |
| 01–04 | Requirements, Next.js app, responsive layout and isolated Neon database with pgvector |
| 05–06 | Hosted Google sign-in, sign-out and returning to the review queue, local membership and session isolation tests, local document import |
| 07–08 | Groq Free GPT-OSS 120B live extraction and tool argument validation on fictional samples. MCP Inspector passed tools, resources, prompts and calls locally |
| 09–12 | Comparison, search, review and evidence. Hosted MCP verified two claims per source and two issues. The two issues remain open for human review |
| 13–14 | 14 unit and 8 browser tests passed, including first visits at 1440, 390 and 320 pixels. The browser suite took 34.2 seconds. Both database integration tests passed on the preceding build. TypeScript, lint, protected HTTP and browser tests passed. Vercel Preview dpl_4mc1MGi6z6E11udrmtD5WApU3ndE is ready. Anonymous requests to the root, workspace, sample and MCP routes redirect to Vercel authentication |

The synthetic regression suite covered 200 pairs, 63 true positives and 276 exact excerpts. The rules had previously been tuned on this set. These results cannot predict performance on new client documents. Multi-account isolation and session expiry were tested using synthetic sessions. Only one Google tester was used live.

## Local run

From the project directory run `npm.cmd run build` once after source changes. In two separate terminals run `npm.cmd run start -- -H 127.0.0.1 -p 3210` and `npm.cmd run start:protected`. Open [the local demo](http://127.0.0.1:3210/) for file tests or [the local protected app](http://localhost:3211/) for Google login. This machine already has dependencies and the local configuration.

## Operational limits

- Production stays on the approved blank 404. Google remains in testing mode. Preview comparisons accept built-in examples only. MCP uses the signed server handler internally on Preview.
- NVIDIA verification is unavailable for +92. Groq is the selected provider. Each of the replacement Groq keys expires 27 March 2027. Both model listings returned HTTP 200. Hosted checks may reuse validated results from Neon. The live tool check previously returned HTTP 200 and used 439 tokens. No model action was executed.
- Keep credentials out of source control. Use separate local and sensitive Preview keys. There are zero Vercel project variables outside Preview and zero automation bypasses. Rotate before expiration and register the exact new deployment callback in Google.
- Production access, paid services and unreviewed external data remain outside the approved scope.

**Design choice.** Asal files local demo mein process hoti hain. Groq ko sirf banaye hue A aur B examples milte hain. Is se private data model ko nahi jata, lekin naye documents mein mushkil jumlon ko khud review karna zaroori hai.
Word changes compare up to 1,000 tokens per side, including punctuation and ignoring whitespace. This exact comparison cannot establish meaning across languages. The location example is illustrative. The workspace does not infer room conflicts.
