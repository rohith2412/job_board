import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/mongodb";
import { designProblems, designText, fromLanes, layoutDesign, toExcalidraw, type DesignSpec } from "@/lib/design-drawing";
import { askJSON, parseJSON } from "@/lib/ai-json";
import { DRAW_TOPICS } from "@/lib/promo-week";
import { Note } from "@/models/Note";
import { User } from "@/models/User";

// System design drawings as pages in the admin's notes: made from a spec (by hand or by AI), kept under one
// "System designs" page, and shared, since each one is linked from a LinkedIn post.

const ADMIN_EMAIL = "rohithra75@gmail.com";
const FOLDER_TITLE = "System designs";

async function adminId() {
  const admin = (await User.findOne({ email: ADMIN_EMAIL }).select("_id").lean()) as { _id: unknown } | null;
  if (!admin) throw new Error("No admin account");
  return admin._id;
}

async function folder(owner: unknown) {
  const existing = (await Note.findOne({ owner, parent: null, title: FOLDER_TITLE, board: false, trashedAt: { $exists: false } }).select("_id").lean()) as {
    _id: unknown;
  } | null;
  if (existing) return existing._id;
  const made = await Note.create({ owner, parent: null, title: FOLDER_TITLE, icon: "🧩", content: { type: "doc", content: [{ type: "paragraph" }] }, order: Date.now() });
  return made._id;
}

// Saves the drawing as a shared page; returns its id, title and public link id.
export async function createDesignPage(spec: DesignSpec, icon = "🧩") {
  await connectDB();
  const owner = await adminId();
  const parent = await folder(owner);
  const elements = toExcalidraw(layoutDesign(spec));
  const note = await Note.create({
    owner,
    parent,
    title: spec.title,
    icon,
    board: true,
    content: { type: "doc", content: [{ type: "drawing", attrs: { elements } }] },
    text: designText(spec),
    order: Date.now(),
    shared: true,
    shareId: randomBytes(12).toString("base64url"),
  });
  return { id: String(note._id), title: note.title, shareId: note.shareId as string };
}

// Redraws an existing design page from a new spec, keeping its link.
export async function updateDesignPage(id: string, spec: DesignSpec) {
  await connectDB();
  const owner = await adminId();
  const elements = toExcalidraw(layoutDesign(spec));
  const note = await Note.findOneAndUpdate(
    { _id: id, owner, board: true },
    { $set: { title: spec.title, content: { type: "doc", content: [{ type: "drawing", attrs: { elements } }] }, text: designText(spec) }, $inc: { rev: 1 } },
    { new: true }
  );
  if (!note) throw new Error("No such drawing page");
  return { id: String(note._id), title: note.title, shareId: note.shareId as string };
}

async function drawnTitles() {
  await connectDB();
  const owner = await adminId();
  return ((await Note.find({ owner, board: true, trashedAt: { $exists: false } }).select("title").lean()) as unknown as { title: string }[]).map((n) =>
    n.title.toLowerCase()
  );
}

// A drawing's page is titled "<topic> - system design", so a topic is drawn when a page has that title.
const isDrawn = (titles: string[], topic: string) => titles.some((t) => t.startsWith(`${topic.toLowerCase()} - `));

// Topics from the list that already have a drawing page.
export async function drawnTopics() {
  const titles = await drawnTitles();
  return DRAW_TOPICS.filter((t) => isDrawn(titles, t));
}

// The next topic nobody has drawn yet, going down the same list the "what should I draw next" polls offer. When the
// list runs out the AI suggests a new one, so drawings never stop.
export async function nextDesignTopic(): Promise<string | null> {
  const titles = await drawnTitles();
  const listed = DRAW_TOPICS.find((t) => !isDrawn(titles, t));
  if (listed) return listed;
  const answer = parseJSON<{ topic?: string }>(
    await askJSON(
      [
        {
          role: "user",
          content: `Suggest one well-known app, product or classic interview problem whose system design software engineering students in India would want to see drawn. Prefer Indian apps. Not any of these: ${titles.join("; ")}. Reply as JSON: {"topic": "<name, under 30 characters>"}`,
        },
      ],
      { temperature: 0.9 }
    )
  );
  const topic = answer?.topic?.trim().replace(/\s+-\s+system design$/i, "");
  return topic && topic.length <= 30 && !isDrawn(titles, topic) ? topic : null;
}

// A hand-made design, given to the AI as the example to match in layout, detail and tone.
const EXAMPLE = "{\"title\":\"WhatsApp - system design\",\"subtitle\":\"How a message gets from your phone to theirs, end-to-end encrypted, ~1M times a second\",\"lanes\":[[{\"id\":\"phone\",\"name\":\"Your phone\",\"detail\":\"iOS · Android · Web\",\"kind\":\"app\"},{\"id\":\"gw\",\"name\":\"Chat gateway\",\"detail\":\"1 WebSocket per phone\",\"kind\":\"gateway\",\"step\":1},{\"id\":\"router\",\"name\":\"Message router\",\"detail\":\"sees who, never what\",\"kind\":\"service\",\"step\":2},{\"id\":\"sessions\",\"name\":\"Session store\",\"detail\":\"Redis · user → gateway\",\"kind\":\"storage\",\"step\":3},{\"id\":\"groups\",\"name\":\"Group fan-out\",\"detail\":\"one copy per member\",\"kind\":\"service\",\"arrow\":\"back\"}],[{\"id\":\"their\",\"name\":\"Their phone\",\"detail\":\"gets it on its socket\",\"kind\":\"app\"},{\"id\":\"gw2\",\"name\":\"Chat gateway\",\"detail\":\"their open socket\",\"kind\":\"gateway\",\"arrow\":\"back\"},{\"id\":\"presence\",\"name\":\"Presence\",\"detail\":\"online · last seen\",\"kind\":\"service\",\"arrow\":\"none\"},{\"id\":\"inbox\",\"name\":\"Offline inbox\",\"detail\":\"Cassandra · per user\",\"kind\":\"storage\",\"arrow\":\"none\"},{\"id\":\"push\",\"name\":\"Push service\",\"detail\":\"APNs · FCM\",\"kind\":\"external\"}],[{\"id\":\"media\",\"name\":\"Media service\",\"detail\":\"photos · voice notes\",\"kind\":\"service\"},{\"id\":\"blob\",\"name\":\"Blob storage\",\"detail\":\"S3 + CDN, encrypted\",\"kind\":\"storage\"},{\"id\":\"kafka\",\"name\":\"Kafka\",\"detail\":\"delivery receipts\",\"kind\":\"stream\",\"arrow\":\"none\"},{\"id\":\"lake\",\"name\":\"Data lake\",\"detail\":\"counts only, no content\",\"kind\":\"storage\"}]],\"cross\":[{\"from\":\"router\",\"to\":\"gw2\",\"step\":4},{\"from\":\"router\",\"to\":\"presence\"},{\"from\":\"router\",\"to\":\"inbox\",\"step\":5},{\"from\":\"gw2\",\"to\":\"media\",\"step\":6},{\"from\":\"inbox\",\"to\":\"kafka\"}],\"steps\":[\"Your phone keeps one WebSocket open to a chat gateway; the message goes up it, already encrypted.\",\"The gateway passes it to the message router, which only knows who it's for, not what it says.\",\"The router looks up which gateway the other person is connected to in the Redis session store.\",\"If they're online it goes straight down their socket, and you see two grey ticks.\",\"If they're offline it waits in their Cassandra inbox, and a push notification wakes the phone.\",\"Photos and voice notes go through the media service to S3; the message only carries a link.\"],\"numbers\":[\"2B+ users\",\"100B messages / day\",\"≈ 1.2M messages / s\",\"1 socket per device\",\"E2E: server can't read\"]}";

const SYSTEM = `You draw system design diagrams for software engineering students, the way a senior engineer explains one in an interview: concrete, specific, no filler.
Return only JSON in exactly the same shape as this example:
${EXAMPLE}

How the drawing works:
- "lanes" are three rows. Lane 0 is the main request path, left to right, starting with the client app. Lane 1 is the way back or the read path. Lane 2 is the background or data pipeline. Lanes 0 and 1 hold at most 5 boxes, lane 2 at most 6.
- Each box after the first in a lane gets an arrow from the box before it. "arrow": "back" turns it around (from this box to the one before), "none" leaves it out.
- "cross" joins a box in one lane to a box in the next lane; their positions in the lanes may differ by at most 1, so the arrow never passes over another box.
- Every box needs at least one arrow. Mark exactly one arrow with each step 1 to 6, with "step" on a box (its incoming lane arrow) or on a cross link.
Writing rules:
- title: "<Product> - system design". subtitle: one concrete sentence with a real number, like the example. Never "This diagram shows/illustrates".
- box name under 22 characters; detail under 28 characters naming the real technology or job (Redis, Kafka, Cassandra, S3, CDN, ...).
- steps: 6 plain sentences under 100 characters that follow one request end to end and say why, like the example. No vague verbs like "handles" or "processes".
- numbers: 5 short realistic back-of-the-envelope lines under 24 characters.
- Plain words, no marketing, no emoji.`;

// Asks the site's AI for a design and checks the drawing before using it: problems (arrows over boxes, boxes with no
// arrows, steps with no arrow) are sent back to be fixed, up to three tries. Arrows still crossing are left out.
// Returns null when there's no usable answer.
// `until` stops further tries after that time, so a cron run doesn't run out of time.
export async function aiDesignSpec(topic: string, until = Infinity): Promise<DesignSpec | null> {
  const messages: { role: string; content: string }[] = [
    { role: "system", content: SYSTEM },
    { role: "user", content: `Draw the system design of ${topic}.` },
  ];
  let best: { spec: DesignSpec; score: number } | null = null;
  for (let attempt = 0; attempt < 3 && (attempt === 0 || Date.now() < until); attempt++) {
    const answer = await askJSON(messages);
    if (!answer) continue;
    let spec: DesignSpec | null = null;
    try {
      spec = fromLanes(JSON.parse(answer));
      // Always titled after the topic, so it's known to be drawn.
      if (spec) spec = { ...spec, title: `${topic} - system design` };
    } catch {}
    if (!spec) {
      messages.push({ role: "assistant", content: answer }, { role: "user", content: "That JSON didn't match the shape. Send it again, matching the example exactly." });
      continue;
    }
    const { problems, crossing } = designProblems(layoutDesign(spec));
    const cleaned = { ...spec, links: spec.links.filter((l) => !crossing.some((c) => c.from.id === l.from && c.to.id === l.to)) };
    if (!best || problems.length < best.score) best = { spec: cleaned, score: problems.length };
    if (!problems.length) return spec;
    messages.push({ role: "assistant", content: answer }, { role: "user", content: `${problems.join(" ")} Send the whole JSON again.` });
  }
  return best && best.score <= 1 ? best.spec : null;
}
