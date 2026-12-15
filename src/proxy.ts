import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/blocked-ips";
import { refuse } from "@/lib/firewall";

// Runs before every page and API route: refuses scrapers (see src/lib/firewall.ts) before any work is done for them.
export function proxy(request: NextRequest) {
  const reason = refuse({
    path: request.nextUrl.pathname,
    ip: clientIp(request.headers),
    // Set by Vercel from the visitor's address; absent when running locally.
    country: request.headers.get("x-vercel-ip-country") ?? "",
    userAgent: request.headers.get("user-agent") ?? "",
  });
  if (reason) {
    return new NextResponse("Forbidden", { status: 403, headers: { "Cache-Control": "no-store", "X-Blocked": reason } });
  }
  return NextResponse.next();
}

export const config = {
  // Everything except build files, images and other static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|woff2?|txt|xml)$).*)"],
};
