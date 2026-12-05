// Sends what the reader saw to /api/feed/track. Impressions are batched and each post counts once per
// browser tab session; opening a post or profile also counts once per session.
//
// Nothing is sent until the page has seen a real person: a scroll, tap, click or key press. Automated
// browsers (navigator.webdriver) never send anything. Until then, what was seen waits in `pending`.

const queue = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;
let human = false;
const pending: (() => void)[] = [];

function whenHuman(run: () => void) {
  if (typeof navigator !== "undefined" && navigator.webdriver) return;
  if (human) run();
  else pending.push(run);
}

if (typeof window !== "undefined") {
  const mark = () => {
    if (human) return;
    human = true;
    events.forEach((e) => window.removeEventListener(e, mark, true));
    pending.splice(0).forEach((run) => run());
  };
  const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
  events.forEach((e) => window.addEventListener(e, mark, { capture: true, passive: true }));
}

function once(key: string) {
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch {}
  return true;
}

function send(body: Record<string, unknown>, beacon = false) {
  const data = JSON.stringify(body);
  if (beacon && navigator.sendBeacon?.("/api/feed/track", new Blob([data], { type: "application/json" }))) return;
  fetch("/api/feed/track", { method: "POST", body: data, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
}

function flush(beacon = false) {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!queue.size) return;
  const impressions = [...queue];
  queue.clear();
  send({ impressions }, beacon);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush(true));
}

export function trackImpression(postId: string) {
  whenHuman(() => {
    if (!once(`rb_imp:${postId}`)) return;
    queue.add(postId);
    if (queue.size >= 20) flush();
    else if (!timer) timer = setTimeout(flush, 3000);
  });
}

export function trackPostView(postId: string) {
  whenHuman(() => once(`rb_view:${postId}`) && send({ view: postId }));
}

export function trackProfileView(userId: string) {
  whenHuman(() => once(`rb_prof:${userId}`) && send({ profile: userId }));
}
