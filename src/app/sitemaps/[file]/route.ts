import { sitemapFileXml } from "@/lib/sitemap";

const XML_HEADERS = { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" };

// One file of the sitemap index: pages.xml, or jobs-<n>.xml (lib/sitemap.ts).
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const xml = await sitemapFileXml((await params).file);
  if (xml === null) return new Response("Not found", { status: 404 });
  return new Response(xml, { headers: XML_HEADERS });
}
