import { NextResponse, type NextRequest } from "next/server";
import { clientIp, isBlockedIp } from "@/lib/blocked-ips";

// Runs before every page and API route: refuses blocked scrapers before any work is done for them.
export function proxy(request: NextRequest) {
  if (isBlockedIp(clientIp(request.headers))) {
    return new NextResponse("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.next();
}

export const config = {
  // Everything except build files, images and other static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|woff2?|txt|xml)$).*)"],
};
