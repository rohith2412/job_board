// Runs once when a copy of the site starts, before it answers anyone: loads the variables saved on the admin page
// (site-variables.ts), then looks for changes every minute. If the database can't be reached, Vercel's are used.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { loadVariables } = await import("@/lib/site-variables");
  const load = () => loadVariables().catch((err) => console.error("Couldn't load the saved variables:", err instanceof Error ? err.message : err));
  await Promise.race([load(), new Promise((done) => setTimeout(done, 3000))]);
  setInterval(load, 60_000).unref();
}
