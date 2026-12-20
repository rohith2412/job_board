// Sets up the Mac to run scripts/local-jobs.mjs every hour while it's awake (a macOS LaunchAgent), with its output
// in .local-jobs/run.log. A run missed while the Mac slept happens when it wakes.
//
//   node scripts/install-local-jobs.mjs              install (or update) and start it
//   node scripts/install-local-jobs.mjs --uninstall  stop it and remove it
import { writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const LABEL = "com.reblet.local-jobs";
const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const plist = `${homedir()}/Library/LaunchAgents/${LABEL}.plist`;
const domain = `gui/${process.getuid()}`;

const launchctl = (...a) => {
  try {
    execFileSync("launchctl", a, { stdio: "ignore" });
  } catch {
    // bootout of a job that isn't loaded fails; that's fine
  }
};

launchctl("bootout", `${domain}/${LABEL}`);
if (process.argv.includes("--uninstall")) {
  if (existsSync(plist)) rmSync(plist);
  console.log("Removed: the Mac no longer runs Reblet's jobs.");
  process.exit(0);
}

const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
mkdirSync(`${root}/.local-jobs`, { recursive: true });
mkdirSync(`${homedir()}/Library/LaunchAgents`, { recursive: true });
writeFileSync(
  plist,
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${xml(process.execPath)}</string>
    <string>${xml(`${root}/scripts/local-jobs.mjs`)}</string>
  </array>
  <key>WorkingDirectory</key><string>${xml(root)}</string>
  <key>StartInterval</key><integer>3600</integer>
  <key>RunAtLoad</key><true/>
  <key>LowPriorityIO</key><true/>
  <key>ProcessType</key><string>Background</string>
  <key>StandardOutPath</key><string>${xml(`${root}/.local-jobs/run.log`)}</string>
  <key>StandardErrorPath</key><string>${xml(`${root}/.local-jobs/run.log`)}</string>
</dict>
</plist>
`,
);
launchctl("bootstrap", domain, plist);
console.log(`Installed: the Mac runs Reblet's jobs every hour while it's awake, starting now.
Log: ${root}/.local-jobs/run.log
Remove with: node scripts/install-local-jobs.mjs --uninstall`);
