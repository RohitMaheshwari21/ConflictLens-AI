# Application API

Demo code uses lib/domain.ts in browser storage. Protected mode requires the Auth.js session and an Origin matching AUTH_URL. JSON POST /api/workspace uses a workspace string and an op. Limits apply to streamed bytes even without Content-Length. Body cap 180000 bytes. The personal workspace is created on authenticated page load. Open another membership via /?workspace=ID.

| op      | Additional fields                                                | Result                                                          |
| ------- | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| read    | none                                                             | Bounded State with rev, docs, issues, current, runs and notices |
| apply   | rev, cmd, approval for a decision or deletion                    | Updated State                                                   |
| approve | rev and exact decision or deletion cmd                           | Single-use approval UUID expiring in three minutes              |
| search  | query up to 200 characters                                       | Up to ten matching paragraphs                                   |
| member  | account (existing Google subject), role editor, viewer or remove | Owner-only membership change                                    |
| agent   | left and right source UUIDs, operation start, resume or cancel   | Job ID, step and status                                         |

Example comparison command

```json
{
  "op": "apply",
  "workspace": "EXAMPLE",
  "rev": 0,
  "cmd": {
    "op": "compare",
    "sources": [
      { "name": "Spec", "text": "Submit three copies." },
      { "name": "Chat", "text": "Submit two copies." }
    ]
  }
}
```

Decisions use op decide, finding id, status Resolved, Dismissed or Under review, choice left, right or other and a required note. Deletion uses op delete and version id. The approval digest binds subject, workspace, revision and validated command. A browser click requests and consumes it. A stale revision requires reload. The service treats the authenticated user as the approver. No external messages are sent.

With the MCP settings configured the protected comparison screen starts a read-only MCP verification pass over already compared versions. Start once and resume once per step until succeeded. A transient failure retains the step. Checkpoints are stored between requests. Cancelled jobs are terminal. Concurrent retries can repeat a read, never approve a decision. Main comparisons run atomically, independently of MCP.

Errors include SESSION_REQUIRED (401), FORBIDDEN (403), STALE (409), TOO_LARGE (413) and INVALID_REQUEST (400). Re-read before export. Reports use the currently authorized state.

POST /api/sample accepts only workspace and id A through F or capability. A and capability are separate explicit buttons in Workspace access for editors or owners with NVIDIA settings. The capability probe requests one structured tool proposal using synthetic A and B and checks the name and all four supporting excerpts. No proposed function is invoked. It uses a built-in synthetic string. A missing model, budget or validated result returns SAMPLE_UNAVAILABLE. Each attempt reserves 2048 tokens including a conservative prompt allowance and 512 output tokens. Configure conservative caps for the selected tokenizer. No automatic retries. Investigate provider failures before manually retrying. No provider tools or user text are enabled.

POST /api/mcp is separate bearer-authenticated Streamable HTTP. See MCP.md.

