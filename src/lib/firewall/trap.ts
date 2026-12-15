// The address of the firewall's bot trap: a link hidden from people (src/app/layout.tsx) and forbidden to crawlers
// by robots.txt, so whoever opens it is a scraper following every link (src/lib/firewall/index.ts bans them).
export const TRAP_PATH = "/internal/all-jobs";
