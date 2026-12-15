import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/blocked-ips";
import { firewallMode, inspect, worthLogging } from "@/lib/firewall";
import { neighbourhood } from "@/lib/firewall/ip";

// Runs before every page and API route: Reblet's firewall (src/lib/firewall) refuses scrapers before any work is
// done for them.
export async function proxy(request: NextRequest) {
  const mode = firewallMode();
  if (mode === "off") return NextResponse.next();

  const h = request.headers;
  const path = request.nextUrl.pathname;
  const ip = clientIp(h);
  const userAgent = h.get("user-agent") ?? "";
  const reason = await inspect({
    path,
    ip,
    // Set by Vercel from the visitor's address; absent when running locally.
    country: h.get("x-vercel-ip-country") ?? "",
    userAgent,
    secFetchMode: h.get("sec-fetch-mode") ?? "",
    secChUa: h.get("sec-ch-ua") ?? "",
    acceptLanguage: h.get("accept-language") ?? "",
    // The site's own navigation and prefetching send these headers; a full page load doesn't.
    isPageLoad: request.method === "GET" && !path.startsWith("/api/") && !h.has("rsc") && !h.has("next-router-prefetch"),
  });
  if (!reason) return NextResponse.next();

  if (worthLogging(`${neighbourhood(ip)}|${reason}`)) {
    console.warn(`[firewall] ${mode === "log" ? "would refuse" : "refused"} (${reason}) ${ip || "?"} ${h.get("x-vercel-ip-country") ?? ""} ${path} ${userAgent.slice(0, 120)}`);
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
