import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /internal/ holds the firewall's bot trap (src/lib/firewall): only crawlers that ignore this line open it.
        disallow: ["/admin", "/api/", "/internal/"],
      },
    ],
    sitemap: "https://www.reblet.com/sitemap.xml",
  };
}
