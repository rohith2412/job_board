import { connection, NextResponse } from "next/server";
import { getPlaceNames } from "@/lib/data";

// Every place the open jobs name, most jobs first, for the location box on the jobs pages. Asked for once someone
// starts using the box, and kept for an hour so it's rarely worked out again.
export async function GET() {
  await connection();
  return NextResponse.json({ places: await getPlaceNames() }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" } });
}
