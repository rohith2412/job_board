// Node's own fetch has a bug: when a request's time runs out just as its answer starts arriving, Node throws a
// TypeError outside any promise (in abortFetch, reading 'error' of a missing controller). No try/catch can reach it, so
// one slow website stopped a whole run. The Mac runner (scripts/local-jobs.mjs) ignores exactly that error; the request
// itself has already failed as a timeout (http.ts). Anything else unexpected still stops the run.
export function isNodeAbortBug(err: unknown): boolean {
  return err instanceof TypeError && /reading 'error'/.test(err.message) && /\bat abortFetch \(node:internal\/deps\/undici/.test(err.stack ?? "");
}
