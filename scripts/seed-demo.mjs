// Fills a separate DEMO database with sample users, posts, follows, likes and comments for demos.
// It never touches the live database: the target must be named *_demo, and the script refuses otherwise.
//
//   node --env-file=.env.local scripts/seed-demo.mjs            # ~1,000 users
//   node --env-file=.env.local scripts/seed-demo.mjs --users 300
//
// Run the site against it with the "demo" launch config (scripts/demo-dev.mjs).
import mongoose from "mongoose";

const DEMO_DB = "job_board_demo";
const args = process.argv.slice(2);
const USERS = Number(args[args.indexOf("--users") + 1]) || 1050;
const AVATAR_COUNT = 15;

const live = new URL(process.env.MONGODB_URI);
const demo = new URL(process.env.MONGODB_URI);
demo.pathname = `/${DEMO_DB}`;
if (!demo.pathname.endsWith("_demo")) throw new Error("Refusing to seed: target database must end in _demo");

// ---- random helpers ----
let seed = 20261205;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rand() * a.length)];
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
// Heavy-tailed counts: most posts get a little engagement, a few get a lot.
const skewed = (max) => Math.floor(max * Math.pow(rand(), 2.6));
const daysAgo = (d) => new Date(Date.now() - d * 86_400_000 - int(0, 86_399) * 1000);

const NAMES = {
  indian: {
    first: ["Aarav", "Vivaan", "Aditya", "Arjun", "Rohan", "Karthik", "Siddharth", "Rahul", "Ananya", "Diya", "Priya", "Sneha", "Ishita", "Kavya", "Meera", "Aditi", "Nikhil", "Varun", "Pranav", "Harsh", "Shreya", "Pooja", "Riya", "Neha", "Akash", "Vikram", "Ritika", "Tanvi", "Yash", "Aryan"],
    last: ["Sharma", "Patel", "Reddy", "Iyer", "Gupta", "Singh", "Nair", "Rao", "Menon", "Kulkarni", "Joshi", "Verma", "Agarwal", "Krishnan", "Bose", "Chopra", "Desai", "Mehta", "Pillai", "Banerjee"],
  },
  chinese: {
    first: ["Wei", "Jun", "Hao", "Yi", "Lei", "Chen", "Xin", "Yu", "Ming", "Jia", "Tian", "Lin", "Yan", "Rui", "Kai", "Mei", "Ling", "Xiao", "Zhen", "Hui", "Kevin", "Angela", "Eric", "Grace", "Jason", "Vivian", "Andy", "Cindy"],
    last: ["Wang", "Li", "Zhang", "Liu", "Chen", "Yang", "Huang", "Zhao", "Wu", "Zhou", "Xu", "Sun", "Ma", "Zhu", "Hu", "Guo", "He", "Lin", "Luo", "Gao"],
  },
  american: {
    first: ["Ethan", "Olivia", "Liam", "Emma", "Noah", "Ava", "Mason", "Sophia", "Lucas", "Mia", "Logan", "Harper", "Jack", "Ella", "Owen", "Chloe", "Ryan", "Grace", "Tyler", "Hannah", "Nathan", "Zoe", "Dylan", "Lily", "Caleb", "Nora"],
    last: ["Smith", "Johnson", "Brown", "Miller", "Davis", "Wilson", "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Martin", "Lee", "Walker", "Hall", "Allen", "Young", "King", "Wright", "Scott"],
  },
};
const SCHOOLS = ["UofT", "Waterloo", "UBC", "McGill", "Western", "Queen's", "York U", "TMU", "SFU", "Carleton", "Georgia Tech", "UIUC", "Purdue", "UT Austin", "UCLA", "UC San Diego", "UMich", "Northeastern", "ASU", "Rutgers", "IIT Bombay", "IIT Delhi", "BITS Pilani", "VIT", "NIT Trichy"];
const GOALS = ["looking for Summer 2027 SWE internships", "hunting for new grad roles", "applying to Winter 2027 co-ops", "prepping for OAs", "into backend + distributed systems", "building ML side projects", "iOS dev, looking for internships", "frontend + React, open to internships", "grinding LeetCode, 300 done", "first internship search, any advice welcome"];

function makeUser(i) {
  const group = rand() < 0.4 ? "indian" : rand() < 0.5 ? "chinese" : "american";
  const n = NAMES[group];
  const name = `${pick(n.first)} ${pick(n.last)}`;
  const year = pick(["'26", "'27", "'27", "'28", "'28", "'29"]);
  const bio = rand() < 0.8 ? `CS @ ${pick(SCHOOLS)} ${year} · ${pick(GOALS)}` : "";
  const joined = daysAgo(int(1, 75));
  return {
    email: `demo-user-${i}@demo.reblet.invalid`,
    name,
    image: `avatar:${int(1, AVATAR_COUNT)}`,
    bio,
    region: group === "indian" && rand() < 0.4 ? "IN" : rand() < 0.5 ? "CA" : "US",
    createdAt: joined,
    updatedAt: joined,
  };
}

// ---- AI writing (demo text only) ----
// One request with a timeout, retried up to 3 times; a hung request can't stall the whole seed.
async function chatJSON(prompt) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model: "gpt-4o-mini", temperature: 1, max_tokens: 3000, response_format: { type: "json_object" }, messages: [{ role: "user", content: prompt }] }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!res.ok) throw new Error(`OpenAI ${res.status}`);
      const data = await res.json();
      return JSON.parse(data.choices[0].message.content);
    } catch (err) {
      if (attempt === 3) throw err;
    }
  }
}

// Runs `make` in parallel rounds until `count` items exist.
async function collect(count, label, make) {
  const out = [];
  while (out.length < count) {
    const rounds = await Promise.allSettled(Array.from({ length: 6 }, make));
    for (const r of rounds) if (r.status === "fulfilled") out.push(...r.value);
    process.stdout.write(`\r  ${label} written: ${Math.min(out.length, count)}/${count}`);
  }
  console.log();
  return out.slice(0, count);
}

const THEMES = [
  "getting an OA invite or finishing an OA", "a rejection email and how they're coping", "landing an interview", "an offer they just got",
  "a LeetCode milestone", "a question about resume formatting", "asking which companies are still hiring interns", "a side project they shipped",
  "interview nerves before a final round", "a referral that worked", "asking how to prepare for system design as an intern", "co-op search in Canada",
  "comparing two offers", "studying for technical interviews while taking classes", "a behavioral interview question that stumped them",
  "a tip that helped them get more callbacks", "asking about new grad timelines", "visa or work authorization worries as an international student",
];

function writePosts(count) {
  return collect(count, "posts", async () => {
    const themes = Array.from({ length: 6 }, () => pick(THEMES)).join("; ");
    const data = await chatJSON(`Write 25 short, varied social feed posts by different computer science students job hunting for SWE internships or new grad roles (Canada, US, India).
Mix these situations: ${themes}.
Vary tone and length (40-400 characters). Casual, specific, believable; some ask questions, some share wins or frustrations. Use generic details (no real people's names, no made-up statistics about companies).
At most a few posts may name a well-known company. No hashtags, at most one emoji in a few posts.
Return JSON: {"posts": ["...", ...]}`);
    return (data.posts ?? []).filter((p) => typeof p === "string" && p.trim().length > 20);
  });
}

function writeComments(count) {
  return collect(count, "comments", async () => {
    const data = await chatJSON(`Write 50 short replies students might leave under other students' job-search posts (congrats, advice, questions, relatable reactions, tips).
5-160 characters each, casual, varied, no hashtags, emojis rarely. Generic enough to fit many posts.
Return JSON: {"comments": ["...", ...]}`);
    return (data.comments ?? []).filter((c) => typeof c === "string" && c.trim());
  });
}

// ---- seed ----
console.log(`Seeding ${DEMO_DB} (live database is untouched)`);
const liveConn = await mongoose.createConnection(live.toString()).asPromise();
const db = (await mongoose.createConnection(demo.toString()).asPromise()).db;
if (db.databaseName !== DEMO_DB) throw new Error(`Refusing to seed ${db.databaseName}`);

for (const c of ["users", "posts", "postlikes", "postcomments", "follows", "savedjobs", "companylogos", "featuredstudents", "companies"]) {
  await db.collection(c).deleteMany({});
}

// Real job board data (read from live, copied into the demo) so /jobs looks normal.
for (const c of ["savedjobs", "companylogos", "featuredstudents", "companies"]) {
  const docs = await liveConn.db.collection(c).find({}).toArray();
  if (docs.length) await db.collection(c).insertMany(docs);
  console.log(`  copied ${docs.length} ${c}`);
}
await liveConn.close();

const users = Array.from({ length: USERS }, (_, i) => makeUser(i + 1));
const userIds = Object.values((await db.collection("users").insertMany(users)).insertedIds);
console.log(`  users: ${userIds.length}`);

const postTexts = await writePosts(Math.min(450, Math.round(USERS * 0.45)));
const commentPool = await writeComments(400);

// Topic tag from the post's wording, like a student picking a flair.
function guessTopic(text) {
  const t = text.toLowerCase();
  if (/\boffer\b|got the job|accepted|signed/.test(t)) return "offer";
  if (/\boa\b|online assessment|hackerrank|codesignal|coding assessment/.test(t)) return "oa";
  if (/reject|rejection|didn'?t make it|turned down/.test(t)) return "rejection";
  if (/resume|cv\b|linkedin profile/.test(t)) return "resume";
  if (/interview|onsite|final round|recruiter call/.test(t)) return "interview";
  if (/\?/.test(t)) return "question";
  if (/shipped|milestone|finally|solved|landed|proud/.test(t)) return "win";
  return null;
}

const posts = postTexts.map((text) => {
  const at = daysAgo(Math.pow(rand(), 1.6) * 30);
  const topic = guessTopic(text);
  return { author: pick(userIds), text, images: [], ...(topic ? { topic } : {}), likeCount: 0, commentCount: 0, createdAt: at, updatedAt: at };
});
const postIds = Object.values((await db.collection("posts").insertMany(posts)).insertedIds);

// Follows: most people follow a handful, some follow many.
const follows = new Map();
for (const follower of userIds) {
  for (let k = 0, n = 3 + skewed(60); k < n; k++) {
    const following = pick(userIds);
    if (String(following) === String(follower)) continue;
    follows.set(`${follower}|${following}`, { follower, following, createdAt: daysAgo(int(0, 60)) });
  }
}
await db.collection("follows").insertMany([...follows.values()]);
console.log(`  follows: ${follows.size}`);

let likeTotal = 0;
let commentTotal = 0;
for (let i = 0; i < postIds.length; i++) {
  const likers = new Set();
  for (let k = 0, n = skewed(180); k < n; k++) likers.add(String(pick(userIds)));
  if (likers.size) {
    await db.collection("postlikes").insertMany([...likers].map((u) => ({ post: postIds[i], user: new mongoose.Types.ObjectId(u), createdAt: posts[i].createdAt })));
  }
  const comments = Array.from({ length: skewed(12) }, () => {
    // Replies land after the post but never in the future.
    const at = new Date(Math.min(posts[i].createdAt.getTime() + int(5, 2880) * 60_000, Date.now() - int(1, 120) * 60_000));
    return { post: postIds[i], author: pick(userIds), text: pick(commentPool), createdAt: at, updatedAt: at };
  });
  if (comments.length) await db.collection("postcomments").insertMany(comments);
  await db.collection("posts").updateOne({ _id: postIds[i] }, { $set: { likeCount: likers.size, commentCount: comments.length } });
  likeTotal += likers.size;
  commentTotal += comments.length;
}
console.log(`  posts: ${postIds.length}, likes: ${likeTotal}, comments: ${commentTotal}`);

// The AI accounts (marked with an AI badge on the site), each with a few posts written in their voice.
const BOTS = [
  ["interview-coach", "Interview Coach", "AI · One SWE interview question a day, with hints.", 14, "a short interview practice question with one hint"],
  ["resume-coach", "Resume Coach", "AI · Resume and LinkedIn tips for SWE internships and new grad roles.", 7, "one concrete resume or LinkedIn tip with a before/after example"],
  ["new-grad-navigator", "New Grad Navigator", "AI · Job search strategy for SWE students: timelines, referrals, offers.", 3, "one job-search tactic with a short template"],
  ["coop-corner", "Co-op Corner", "AI · Advice for Canadian co-op and international students.", 5, "one tip about co-op or international student job searching"],
  ["assistant", "Reblet Assistant", "AI · Answers questions about internships and interviews. Mention @assistant to ask.", 1, null],
];
for (const [key, name, bio, avatar, topic] of BOTS) {
  const joined = daysAgo(40);
  const { insertedId } = await db.collection("users").insertOne({ email: `${key}@ai.reblet.com`, name, bio, image: `avatar:${avatar}`, createdAt: joined, updatedAt: joined });
  if (!topic) continue;
  const data = await chatJSON(`You are "${name}", an AI account on Reblet, a community for software engineering students. Write 4 different feed posts, each about ${topic}. Plain text, 250-550 characters, concrete, no filler or sign-offs, no hashtags. Return JSON: {"posts": ["..."]}`);
  const texts = (data.posts ?? []).map((p) => (typeof p === "string" ? p : Object.values(p ?? {}).filter((v) => typeof v === "string").join("\n\n"))).filter((t) => t.trim());
  for (const [k, text] of texts.entries()) {
    const at = daysAgo(k * 2 + rand());
    await db.collection("posts").insertOne({ author: insertedId, text, images: [], likeCount: 0, commentCount: 0, createdAt: at, updatedAt: at });
  }
}
console.log("  AI accounts: 5");
await mongoose.disconnect();
console.log("Done. Start the site with the \"demo\" launch config.");
process.exit(0);
