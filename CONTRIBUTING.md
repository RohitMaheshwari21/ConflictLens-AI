# Working on ConflictLens AI

Start with the [local demo](README.md#quick-start). Use a branch for each change and keep each pull request focused on one user-visible outcome.

## Before opening a pull request

- Reproduce the problem using fictional examples. Include the expected result, actual result and reproduction steps. For UI changes, check a narrow phone screen and a desktop viewport.
- Add regression coverage under `tests/unit`, `tests/integration` or `tests/browser`. For extraction changes, check both the normalized value and the exact supporting excerpt.
- Run the [verification commands](README.md#verification). The optional local neural search test skips when weights are absent. GitHub Actions uses synthetic sessions and an isolated database.
- Document changes to configuration, access controls, storage or supported formats. Keep credentials, generated workers, model weights and real documents out of commits.

## Privacy

Use minimal fictional data in issues, screenshots and logs. Never post credentials, OAuth callback query strings, database URLs or real user documents. For a sensitive vulnerability, contact the maintainer privately before sharing details. Avoid tests against the hosted deployment.

## Pull request notes

Explain what changed, how you tested it, and any limitations. State whether migrations or configuration changes are needed. A successful CI run checks the code and does not deploy it to Vercel.
