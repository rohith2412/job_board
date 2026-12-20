import { connection } from "next/server";
import { sitemapXml } from "@/lib/sitemap";

// Every page and job in this one file, or an index of files once there are too many (lib/sitemap.ts). Built when
// asked for, and kept by Vercel's CDN for an hour.
export async function GET() {
  await connection();
  return new Response(await sitemapXml(), { headers: XML_HEADERS });
}

const XML_HEADERS = { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" };
