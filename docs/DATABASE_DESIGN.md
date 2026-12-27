# PostgreSQL operations

Use an isolated development branch. Set DATABASE_URL_UNPOOLED to its direct TLS connection and DATABASE_URL to its pooled endpoint. Run npm run migrate once from a trusted machine. Run npm run seed only on a disposable test database. The seed owner is synthetic and has no Google login. The CLI uses process environment variables. The web server also loads ignored .env.local files.

001 defines the identity and workspace graph. The verified Google subject owns a personal workspace with the same ID. Membership gates every state read before source loading. Auth.js uses encrypted expiring JWT cookies. The sessions table is reserved for future database sessions.

Workspace JSON is the canonical bounded aggregate. In one transaction the service locks it, checks its revision and projects immutable versions, chunks, claims, findings, evidence, decisions and notifications. Documents are unique by workspace and name. Hashes include text and optional source date. A version is reused only under the same logical document. 002 adds pgvector columns. 003 adds an independent 384-dimensional MiniLM vector, its model version and persisted agent summaries. Apply all three migrations even if embeddings are disabled. Older versions lose vector matches on revision and remain available for lexical review until deleted. Normalized tables support retrieval and integrity checks. History is append-only at the service boundary until deletion. Writers must go through the service.

Limits include 60 versions, 500 comparisons, 500 lines per server source and 900,000 serialized state characters. One compare command accepts two through five sources. Text stays until owner removal. Removing a version also removes whole findings and histories referencing it, associated claims and chunks, run and cache records. Usage counters contain no source text. Exports saved by users and prior backups remain outside deletion. Clear browser site data to erase all demo data. Demo browser storage is shared by anyone using that profile.

Before upgrades create a restricted database branch or encrypted pg_dump backup. Restore into an isolated database and validate memberships and citations. Apply numbered SQL in order inside a transaction. On failure roll back the transaction. For application rollback revert to the last compatible build, keep additive columns and reconcile any post-backup changes before switching databases. Never reset a shared database. Schedule expired approval and usage cleanup according to your retention policy before a real pilot.

Local integration tests run the SQL twice using PGlite with pgvector and no production network connection. They cannot verify Neon TLS, pooling, quotas or backups.

