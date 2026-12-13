import type { Deps } from "../http";

// A pretend internet for fetcher tests: each address answers with whatever the test says, and every host
// resolves to a public address unless the test says otherwise.
export type Route = (req: { url: string; headers: Record<string, string> }) => Response | Promise<Response>;

export function fakeDeps(routes: Record<string, Route>, opts: { ips?: Record<string, string[]> } = {}) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const sleeps: number[] = [];
  const deps: Deps = {
    fetch: (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      const headers = Object.fromEntries(Object.entries((init?.headers as Record<string, string>) ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
      calls.push({ url, headers });
      const route = routes[url];
      if (!route) return new Response("not here", { status: 404 });
      return route({ url, headers });
    }) as typeof fetch,
    lookup: async (host) => opts.ips?.[host] ?? ["93.184.216.34"],
    sleep: async (ms) => {
      sleeps.push(ms);
    },
  };
  return { deps, calls, sleeps };
}

export const html = (body: string, init: ResponseInit = {}) =>
  new Response(body, { ...init, headers: { "content-type": "text/html; charset=utf-8", ...(init.headers as Record<string, string>) } });
