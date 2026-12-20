import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clientIp } from "@/lib/blocked-ips";
import { firewallMode, inspect, worthLogging } from "@/lib/firewall";
import { currentRules, refreshRules } from "@/lib/firewall/admin-rules";
import { neighbourhood } from "@/lib/firewall/ip";
import { firewallKey, KEY_HEADER, reportingEnabled } from "@/lib/firewall/key";
import { crawlerName, recordBlock, recordRequest, takeReport, type Report } from "@/lib/firewall/report";

// Sends what the firewall saw to the site's API, which saves it for the admin panel's Firewall tab.
async function sendReport(url: string, key: string, report: Report) {
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", [KEY_HEADER]: key },
      body: JSON.stringify(report),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch (e) {
    if (worthLogging("report-failed")) console.warn("[firewall] couldn't save the report:", e instanceof Error ? e.message : e);
  }
}

// Runs before every page and API route: Reblet's firewall (src/lib/firewall) refuses scrapers before any work is
// done for them, and keeps a record of what it refused for the admin panel.
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const mode = firewallMode();
  if (mode === "off") return NextResponse.next();

  const h = request.headers;
  const path = request.nextUrl.pathname;
  const now = Date.now();
  const key = reportingEnabled() ? firewallKey() : null;
  const origin = request.nextUrl.origin;
  if (key) {
    // The admin panel's rules, refreshed in the background about every five minutes.
    const refreshing = refreshRules(`${origin}/api/firewall/rules`, { [KEY_HEADER]: key }, now);
    if (refreshing) event.waitUntil(refreshing);
  }

  const ip = clientIp(h);
  const country = h.get("x-vercel-ip-country") ?? "";
  const userAgent = h.get("user-agent") ?? "";
  const reason = await inspect({
    path,
    ip,
    // Set by Vercel from the visitor's address; absent when running locally.
    country,
    userAgent,
    secFetchMode: h.get("sec-fetch-mode") ?? "",
    secChUa: h.get("sec-ch-ua") ?? "",
    acceptLanguage: h.get("accept-language") ?? "",
    // The site's own navigation and prefetching send these headers; a full page load doesn't.
    isPageLoad: request.method === "GET" && !path.startsWith("/api/") && !h.has("rsc") && !h.has("next-router-prefetch"),
    rules: currentRules(),
    now,
  });

  if (key && !path.startsWith("/api/firewall/")) {
    recordRequest(now, reason ? null : crawlerName(userAgent));
    if (reason) recordBlock({ reason, ip, area: neighbourhood(ip), country, userAgent, path }, now);
    const report = takeReport(now);
    if (report) event.waitUntil(sendReport(`${origin}/api/firewall/report`, key, report));
  }

  if (!reason) return NextResponse.next();
  // Saved blocks go to the admin Firewall tab; a log line only where they aren't saved (local runs, log mode).
  if ((!key || mode === "log") && worthLogging(`${neighbourhood(ip)}|${reason}`)) {
    console.warn(`[firewall] ${mode === "log" ? "would refuse" : "refused"} (${reason}) ${ip || "?"} ${country} ${path} ${userAgent.slice(0, 120)}`);
  }
  if (mode === "log") return NextResponse.next();
  return new NextResponse("Forbidden", {
    status: 403,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Blocked": reason },
  });
}

export const config = {
  // Everything except build files, images and other static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|woff2?|txt|xml)$).*)"],
};
