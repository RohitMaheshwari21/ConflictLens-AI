import { loadEnvFile } from "node:process";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

// Keep the local demo on 3210 and its browser storage separate.
for (const file of [".local/conflictlens-neon.env", ".env.local"]) {
  if (existsSync(file)) loadEnvFile(file);
}
const required = [
  "AUTH_SECRET",
  "AUTH_GOOGLE_ID",
  "AUTH_GOOGLE_SECRET",
  "DATABASE_URL",
];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error("Missing protected settings:", missing.join(", "));
  process.exit(1);
}
const origin = "http://localhost:3211";
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3211"],
  {
    stdio: "inherit",
    windowsHide: true,
    env: {
      ...process.env,
      APP_MODE: "protected",
      AUTH_URL: origin,
      MCP_SERVER_URL: "http://127.0.0.1:3211/api/mcp",
    },
  },
);
child.once("exit", (code) => process.exit(code ?? 1));
