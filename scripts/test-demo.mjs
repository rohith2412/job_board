// Runs the tests, including the ones that read and write the registry, against the demo database. The live
// database is never touched: the address is switched to job_board_demo the same way `scripts/demo-dev.mjs` does.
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
env.DEMO_DB_TESTS = "1";
Object.assign(env, await startDemoD1());
// One file at a time: the database tests share one database and count what's in it.
spawn("npx", ["vitest", "run", "--no-file-parallelism", "--hook-timeout=30000", "--test-timeout=30000", ...process.argv.slice(2)], { cwd: root, env, stdio: "inherit" }).on("exit", (c) => process.exit(c ?? 0));
