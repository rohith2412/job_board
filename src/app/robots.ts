import type { MetadataRoute } from "next";

// Crawlers that send no visitors but crawl every job page, which Vercel bills for (Dec 2026: over half of all
// requests). AI training crawlers, SEO-tool crawlers and search engines for other countries. Google, Bing, Apple,
// DuckDuckGo and the AI search crawlers that link back (ChatGPT search, Perplexity, Meta AI) are still welcome.
const NO_VISITORS = [
  "GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Amazonbot", "meta-externalagent", "Bytespider", "GoogleOther",
  "Google-Extended", "Applebot-Extended", "cohere-ai", "Diffbot", "ImagesiftBot", "Timpibot", "omgili",
  "AhrefsBot", "SemrushBot", "SERankingBacklinksBot", "SerpstatBot", "MJ12bot", "DotBot", "BLEXBot", "DataForSeoBot",
  "Barkrowler", "PetalBot", "YandexBot", "ShapBot", "ReflectionBot", "KeenableBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: NO_VISITORS, disallow: "/" },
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
