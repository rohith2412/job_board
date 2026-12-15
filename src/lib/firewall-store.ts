// The firewall's records in the database: what it blocked (firewall_blocks, one row per address, reason and
// browser name a day, kept 60 days), daily totals (firewall_days), and the rules set in the admin panel (the
// "firewall" document in settings). Written by src/app/api/firewall/*, read by the admin panel's Firewall tab.
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { DEFAULT_RULES, normalizeAddress, normalizeCountry, type AdminRules } from "@/lib/firewall/admin-rules";
import { dayOf, type BlockEntry, type Report } from "@/lib/firewall/report";

type BlockDoc = Omit<BlockEntry, "first" | "last"> & { firstSeen: Date; lastSeen: Date };
type DayDoc = { _id: string; requests: number; blocked: number; crawlers?: Record<string, number> };
type RulesDoc = AdminRules & { _id: string; updatedAt: Date };

const KEEP_DAYS = 60;
const blocks = () => mongoose.connection.collection<BlockDoc>("firewall_blocks");
const days = () => mongoose.connection.collection<DayDoc>("firewall_days");
const settings = () => mongoose.connection.collection<RulesDoc>("settings");

let indexed: Promise<unknown> | null = null;
function ensureIndexes() {
  indexed ??= Promise.all([
    blocks().createIndex({ day: 1, reason: 1, ip: 1, userAgent: 1 }, { unique: true }),
    blocks().createIndex({ lastSeen: 1 }, { expireAfterSeconds: KEEP_DAYS * 86_400 }),
  ]).catch((e) => {
    indexed = null;
    throw e;
  });
  return indexed;
}

const text = (v: unknown, max: number) => String(v ?? "").slice(0, max);
// Crawler names become field names, so only plain letters, digits and dashes.
const fieldName = (v: string) => v.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "other";
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export async function saveReport(report: Report): Promise<{ blocks: number; days: number }> {
  await connectDB();
  await ensureIndexes();
  const rows = (Array.isArray(report.blocks) ? report.blocks : []).slice(0, 1000).filter((b) => isDay(b?.day));
  if (rows.length) {
    await blocks().bulkWrite(
      rows.map((b) => ({
        updateOne: {
          filter: { day: b.day, reason: text(b.reason, 80), ip: text(b.ip, 64), userAgent: text(b.userAgent, 300) },
          update: {
            $inc: { count: Math.max(1, Math.min(1e6, Math.floor(Number(b.count) || 1))) },
            $set: { area: text(b.area, 64), country: text(b.country, 2).toUpperCase(), path: text(b.path, 200) },
            $min: { firstSeen: new Date(Number(b.first) || Date.now()) },
            $max: { lastSeen: new Date(Number(b.last) || Date.now()) },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }
  const dayRows = Object.entries(report.days ?? {}).filter(([d]) => isDay(d)).slice(0, 5);
  for (const [day, t] of dayRows) {
    const inc: Record<string, number> = { requests: Math.max(0, Number(t.requests) || 0), blocked: Math.max(0, Number(t.blocked) || 0) };
    for (const [name, n] of Object.entries(t.crawlers ?? {}).slice(0, 100)) inc[`crawlers.${fieldName(name)}`] = Math.max(0, Number(n) || 0);
    await days().updateOne({ _id: day }, { $inc: inc }, { upsert: true });
  }
  return { blocks: rows.length, days: dayRows.length };
}

export async function loadRules(): Promise<AdminRules> {
  await connectDB();
  const doc = await settings().findOne({ _id: "firewall" });
  return {
    blockAddresses: doc?.blockAddresses ?? DEFAULT_RULES.blockAddresses,
    allowAddresses: doc?.allowAddresses ?? DEFAULT_RULES.allowAddresses,
    blockCountries: doc?.blockCountries ?? DEFAULT_RULES.blockCountries,
  };
}

export type RuleChange = { action: "block" | "unblock" | "allow" | "unallow" | "blockCountry" | "unblockCountry"; value: string };

// Applies one change from the admin panel; returns the new rules, or an error to show.
export async function changeRules({ action, value }: RuleChange): Promise<AdminRules | { error: string }> {
  const isCountry = action === "blockCountry" || action === "unblockCountry";
  const v = isCountry ? normalizeCountry(value) : normalizeAddress(value);
  if (!v) return { error: isCountry ? "Use a two-letter country code, like CN." : "That isn't an address or range (like 1.2.3.4 or 1.2.3.0/24)." };
  const field = { block: "blockAddresses", unblock: "blockAddresses", allow: "allowAddresses", unallow: "allowAddresses", blockCountry: "blockCountries", unblockCountry: "blockCountries" }[action] as keyof AdminRules;
  const adding = action === "block" || action === "allow" || action === "blockCountry";
  const rules = await loadRules();
  const list = rules[field].filter((x) => x !== v);
  if (adding) list.unshift(v);
  const next = { ...rules, [field]: list.slice(0, 500) };
  // Blocking an address takes it off the always-allow list, and the other way round.
  if (action === "block") next.allowAddresses = next.allowAddresses.filter((x) => x !== v);
  if (action === "allow") next.blockAddresses = next.blockAddresses.filter((x) => x !== v);
  await settings().updateOne({ _id: "firewall" }, { $set: { ...next, updatedAt: new Date() } }, { upsert: true });
  return next;
}

export type FirewallSummary = Awaited<ReturnType<typeof firewallSummary>>;

// Everything the admin panel's Firewall tab shows, for the last `range` days (1 = today), in one database trip
// for the blocks and one for the daily totals.
export async function firewallSummary(range: number, now = Date.now()) {
  await connectDB();
  const from = dayOf(now - (range - 1) * 86_400_000);
  const [facets, dayDocs] = await Promise.all([
    blocks()
      .aggregate<{
        total: { blocked: number; addresses: number }[];
        reasons: { _id: string; count: number }[];
        countries: { _id: string; count: number }[];
        addresses: { _id: string; count: number; country: string; reasons: string[]; lastSeen: Date; userAgent: string; path: string }[];
        agents: { _id: string; count: number; addresses: number }[];
        recent: { reason: string; ip: string; country: string; userAgent: string; path: string; count: number; lastSeen: Date }[];
      }>([
        { $match: { day: { $gte: from } } },
        {
          $facet: {
            total: [{ $group: { _id: "$ip", count: { $sum: "$count" } } }, { $group: { _id: null, blocked: { $sum: "$count" }, addresses: { $sum: 1 } } }],
            reasons: [{ $group: { _id: { $replaceAll: { input: "$reason", find: "banned: ", replacement: "" } }, count: { $sum: "$count" } } }, { $sort: { count: -1 } }],
            countries: [{ $group: { _id: "$country", count: { $sum: "$count" } } }, { $sort: { count: -1 } }, { $limit: 15 }],
            addresses: [
              { $sort: { lastSeen: -1 } },
              { $group: { _id: "$ip", count: { $sum: "$count" }, country: { $first: "$country" }, reasons: { $addToSet: "$reason" }, lastSeen: { $first: "$lastSeen" }, userAgent: { $first: "$userAgent" }, path: { $first: "$path" } } },
              { $sort: { count: -1 } },
              { $limit: 40 },
            ],
            agents: [{ $group: { _id: "$userAgent", count: { $sum: "$count" }, ips: { $addToSet: "$ip" } } }, { $sort: { count: -1 } }, { $limit: 15 }, { $project: { count: 1, addresses: { $size: "$ips" } } }],
            recent: [{ $sort: { lastSeen: -1 } }, { $limit: 40 }, { $project: { _id: 0, reason: 1, ip: 1, country: 1, userAgent: 1, path: 1, count: 1, lastSeen: 1 } }],
          },
        },
      ])
      .toArray(),
    days().find({ _id: { $gte: from } }).sort({ _id: 1 }).toArray(),
  ]);
  const f = facets[0];
  const crawlers = new Map<string, number>();
  for (const d of dayDocs) for (const [name, n] of Object.entries(d.crawlers ?? {})) crawlers.set(name, (crawlers.get(name) ?? 0) + n);
  return {
    range,
    from,
    blocked: f?.total[0]?.blocked ?? 0,
    addresses: f?.total[0]?.addresses ?? 0,
    requests: dayDocs.reduce((s, d) => s + (d.requests ?? 0), 0),
    days: dayDocs.map((d) => ({ day: d._id, requests: d.requests ?? 0, blocked: d.blocked ?? 0 })),
    reasons: (f?.reasons ?? []).map((r) => ({ reason: r._id, count: r.count })),
    countries: (f?.countries ?? []).map((c) => ({ country: c._id || "?", count: c.count })),
    topAddresses: (f?.addresses ?? []).map((a) => ({ ip: a._id, count: a.count, country: a.country, reasons: a.reasons.map((r) => r.replace(/^banned: /, "")).filter((r, i, all) => all.indexOf(r) === i), lastSeen: a.lastSeen, userAgent: a.userAgent, path: a.path })),
    agents: (f?.agents ?? []).map((a) => ({ userAgent: a._id, count: a.count, addresses: a.addresses })),
    recent: f?.recent ?? [],
    crawlers: [...crawlers.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 15),
  };
}
