# Decisions

- Use browser storage for the key-free local pilot. Parse documents with bundled workers and libraries. Local extraction keeps raw files off the server. The app still needs its own server for assets.
- Keep the demo and protected API separate. A single JSON command endpoint shares service logic with the authenticated MCP adapter. Session identity comes from Google in protected mode. Membership and revision checks run inside database transactions.
- Use deterministic comparison and local concept vectors to keep the synthetic journey reproducible. Each 384-dimensional vector encodes a small bilingual vocabulary as sparse binary features. These are hand-authored concepts. Unrecognized phrases fall back to lexical matching. Optional multilingual MiniLM runs on a local CPU or in a browser worker. The [multilingual MiniLM model card](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2) lists Apache 2.0 and 384 dimensions. MiniLM and concept scores remain separate. Local model weights stay outside the hosted build. Never compare vectors across model versions.
- Use server-only, fixture-only NVIDIA validation. Fail closed on missing configuration. The deterministic provider remains available without a key. The synthetic capability check validates tool arguments without invoking any tool. General document inference remains disabled.
- A read-only agent checks existing versions through MCP with persisted progress. State-changing tools require an explicit user action. Do not send external clarifications. Keep prior human choices attached on reopening.
- Use Tailwind, Lucide, Radix Dialog and custom controls following the shadcn composition pattern. No generated shadcn registry dependency.
- Local PostgreSQL integration uses PGlite with pgvector. The deployment adapter uses Drizzle and node-postgres. No hosting or commercial service was provisioned.

