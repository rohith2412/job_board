// Starts `next dev` against the demo database with a "Demo data" banner, on port 3000 (where Google sign-in returns).
// The live site and live database are untouched.
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { startDemoD1 } from "./demo-d1.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const env = { ...process.env };
for (const line of readFileSync(`${root}/.env.local`, "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !(m[1] in env)) env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const uri = new URL(env.MONGODB_URI);
uri.pathname = "/job_board_demo";
env.MONGODB_URI = uri.toString();
env.NEXT_PUBLIC_DEMO_MODE = "1";
// Every tab here comes from the same address, so a few of them reloading would get you refused for 30 minutes.
// Run with FIREWALL_MODE=block to try the firewall itself.
env.FIREWALL_MODE = process.env.FIREWALL_MODE ?? "off";
// Full job descriptions: a local file in place of Cloudflare D1.
Object.assign(env, await startDemoD1(`${root}/.local-jobs/demo-d1.sqlite`));
spawn("npx", ["next", "dev", "-p", "3000"], { cwd: root, env, stdio: "inherit" }).on("exit", (c) => process.exit(c ?? 0));
