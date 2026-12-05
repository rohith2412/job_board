// Imports a few accounts from the demo database into the live one as clearly AI-labeled accounts.
// How many is set by FEED_AI_PERSONAS (capped at 10). Each account gets an @ai.reblet.com address, so the
// site shows the AI badge everywhere, and its bio starts with "AI ·". Posts arrive with no likes, comments
// or followers (the demo engagement stays in the demo), and posts naming a company are skipped.
//
//   node --env-file=.env.local scripts/import-ai-personas.mjs           # dry run: shows what would be imported
//   node --env-file=.env.local scripts/import-ai-personas.mjs --apply   # imports
import mongoose from "mongoose";

const CAP = 10;
const APPLY = process.argv.includes("--apply");
const POSTS_EACH = 3;
const wanted = Math.max(0, Math.min(CAP, Math.floor(Number(process.env.FEED_AI_PERSONAS ?? 0)) || 0));

const liveUri = new URL(process.env.MONGODB_URI);
const demoUri = new URL(process.env.MONGODB_URI);
demoUri.pathname = "/job_board_demo";

const live = await mongoose.createConnection(liveUri.toString()).asPromise();
const demo = await mongoose.createConnection(demoUri.toString()).asPromise();
if (demo.db.databaseName !== "job_board_demo") throw new Error("Source must be the demo database");
if (live.db.databaseName === "job_board_demo") throw new Error("Target can't be the demo database");

// Company names from the job board plus well-known ones; posts mentioning any are skipped.
const companies = (await live.db.collection("savedjobs").distinct("company")).filter((c) => c && c.length > 2);
const KNOWN = ["Google", "Meta", "Amazon", "Apple", "Microsoft", "Netflix", "Stripe", "Uber", "Airbnb", "Shopify", "Tesla", "Nvidia", "OpenAI", "IBM", "Oracle", "Salesforce", "Adobe", "Intel", "Spotify", "LinkedIn", "Twitter", "Coinbase", "Robinhood", "Palantir", "Snowflake", "Databricks", "Deloitte", "Accenture", "TCS", "Infosys", "Wipro", "RBC", "TD"];
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COMPANY = new RegExp(`\\b(${[...new Set([...companies, ...KNOWN])].map(escape).join("|")})\\b`, "i");

const already = await live.db.collection("users").countDocuments({ email: /^persona-.*@ai\.reblet\.com$/ });
const need = Math.max(0, wanted - already);
console.log(`FEED_AI_PERSONAS=${wanted} (cap ${CAP}); already imported: ${already}; to import now: ${need}${APPLY ? "" : " (dry run)"}`);

// Keep only the goal from a demo bio ("CS @ Waterloo '27 · looking for ..." -> "looking for ..."),
// so no AI account claims to attend a real school.
const goalOnly = (bio) => bio.split("·").map((s) => s.trim()).filter((s) => s && !/@|'\d\d/.test(s)).join(" · ") || "job hunting in tech";

const picked = [];
const names = new Set((await live.db.collection("users").find({ email: /@ai\.reblet\.com$/ }).project({ name: 1 }).toArray()).map((u) => u.name));
if (need > 0) {
  const candidates = await demo.db
    .collection("users")
    .find({ email: /@demo\.reblet\.invalid$/, bio: { $ne: "" } })
    .project({ name: 1, image: 1, bio: 1, region: 1, createdAt: 1 })
    .limit(400)
    .toArray();
  for (const u of candidates) {
    if (picked.length >= need) break;
    const email = `persona-${u._id}@ai.reblet.com`;
    if (names.has(u.name) || (await live.db.collection("users").findOne({ email }))) continue;
    const posts = (await demo.db.collection("posts").find({ author: u._id }).sort({ createdAt: -1 }).limit(10).toArray())
      .filter((p) => typeof p.text === "string" && p.text.trim() && !COMPANY.test(p.text))
      .slice(0, POSTS_EACH);
    if (!posts.length) continue;
    names.add(u.name);
    picked.push({ u, email, posts, bio: `AI · ${goalOnly(u.bio)}`.slice(0, 160) });
  }
}

for (const { u, email, posts, bio } of picked) {
  console.log(`\n• ${u.name} (AI) <${email}>\n  bio: ${bio}`);
  for (const p of posts) console.log(`  - [${p.topic ?? "no topic"}] ${p.text.slice(0, 110).replace(/\n/g, " ")}`);
}

if (APPLY && picked.length) {
  for (const { u, email, posts, bio } of picked) {
    const now = new Date();
    const { insertedId } = await live.db.collection("users").insertOne({
      email,
      name: u.name,
      image: u.image,
      bio,
      region: u.region ?? "",
      createdAt: u.createdAt ?? now,
      updatedAt: now,
    });
    await live.db.collection("posts").insertMany(
      posts.map((p) => ({
        author: insertedId,
        text: p.text,
        images: [],
        ...(p.topic ? { topic: p.topic } : {}),
        likeCount: 0,
        commentCount: 0,
        createdAt: p.createdAt,
        updatedAt: now,
      }))
    );
  }
  console.log(`\nImported ${picked.length} AI-labeled accounts with ${picked.reduce((n, p) => n + p.posts.length, 0)} posts. No likes, comments or follows were copied.`);
} else if (!APPLY) {
  console.log("\nDry run only. Add --apply to import.");
}

await live.close();
await demo.close();
