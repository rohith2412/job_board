// Every value the app keeps in localStorage, in one place. To store something new, declare it here and use
// it through `storage` (./index.ts) or the hooks in ./react.ts. Bump a key's `version` whenever the shape of
// its data changes: entries saved under the old version are then ignored and cleaned up.

import type { Session } from "next-auth";
import type { PublicPost } from "@/lib/social";

export type StorageScope =
  // Belongs to the browser: preferences, the last session. Kept across sign-outs.
  | "device"
  // Belongs to whoever is signed in: stored under their id and wiped on sign-out.
  | "user";

export interface StorageKey<T> {
  readonly name: string;
  readonly version: number;
  readonly scope: StorageScope;
  /** How long a saved value stays usable, in ms. Omit for values that never go stale. */
  readonly ttl?: number;
  /** For keys with a param (one entry per list, say): how many of the newest entries to keep. */
  readonly maxEntries?: number;
  /** Values larger than this (in characters of JSON) aren't stored. */
  readonly maxBytes?: number;
  /** Rejects stored data of the wrong shape, say from a bug or a hand-edited value. */
  readonly validate?: (value: unknown) => value is T;
  /** Phantom field so TypeScript keeps T attached to the key. */
  readonly __type?: T;
}

/** A preference stored as a plain string under a fixed name, for compatibility (see engine.ts). */
export interface RawKey {
  readonly name: string;
  readonly raw: true;
}

function defineKey<T>(key: Omit<StorageKey<T>, "__type">): StorageKey<T> {
  return key;
}

function rawKey(name: string): RawKey {
  return { name, raw: true };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

export type PostJobDraft = { company: string; title: string; location: string; salary: string; type: string };

export type FeedPage = { posts: PublicPost[]; nextCursor: string | null };

export const KEYS = {
  // ---- Device ----------------------------------------------------------------------------------------

  /** The last session this browser saw, so pages render signed in straight away while it's re-checked. */
  session: defineKey<Session>({
    name: "session",
    version: 1,
    scope: "device",
    ttl: 30 * DAY,
    validate: (v): v is Session => isObject(v) && isObject(v.user) && typeof v.user.id === "string" && typeof v.expires === "string",
  }),

  /** A job a recruiter started on /employers before signing in, filled into the post form afterwards. */
  postJobDraft: defineKey<PostJobDraft>({
    name: "post-job-draft",
    version: 1,
    scope: "device",
    ttl: 7 * DAY,
    maxBytes: 4_000,
    validate: (v): v is PostJobDraft =>
      isObject(v) && ["company", "title", "location", "salary", "type"].every((k) => typeof v[k] === "string"),
  }),

  // ---- Signed-in person ------------------------------------------------------------------------------

  /** Their feed profile id, for the Profile links. */
  feedMe: defineKey<{ id: string }>({
    name: "feed-me",
    version: 1,
    scope: "user",
    ttl: 30 * DAY,
    validate: (v): v is { id: string } => isObject(v) && typeof v.id === "string",
  }),

  /** The first page of each feed list (param: its query string), shown at once on the next visit. */
  feedFirstPage: defineKey<FeedPage>({
    name: "feed-page",
    version: 1,
    scope: "user",
    ttl: DAY,
    maxEntries: 6,
    maxBytes: 250_000,
    validate: (v): v is FeedPage => isObject(v) && Array.isArray(v.posts) && (v.nextCursor === null || typeof v.nextCursor === "string"),
  }),

  /** Badge counts in the header and tab bar. */
  unreadMessages: defineKey<number>({ name: "unread-messages", version: 1, scope: "user", ttl: DAY, validate: isCount }),
  unreadNotifications: defineKey<number>({ name: "unread-notifications", version: 1, scope: "user", ttl: DAY, validate: isCount }),
} as const;

// Older preferences, stored as plain strings under their original names (see engine.ts, "Raw keys").
export const RAW_KEYS = {
  /** "light" | "dark"; absent means follow the device. Read before hydration by THEME_BOOT_SCRIPT. */
  themePref: rawKey("rb_theme_pref"),
  /** "accepted" | "declined". */
  cookieConsent: rawKey("cookie_consent"),
  /** "1" when the feed's left navigation is collapsed to icons. */
  navCollapsed: rawKey("rb_nav_collapsed"),
  /** Time (ms) the featured-student spotlight was last dismissed, and which student it shows next. */
  spotlightDismissedAt: rawKey("featured-spotlight-dismissed-at"),
  spotlightIndex: rawKey("featured-spotlight-index"),
  /** Time (ms) the hiring emails' ad was last closed. */
  emailsAdClosedAt: rawKey("emails-ad-closed-at"),
  /** "1" once this browser has rated a profile on /rank. */
  ratePromoRated: rawKey("rate-promo-rated"),
  /** Notes sidebar layout (JSON) and which pages are expanded in it. */
  notesSidebar: rawKey("rb_notes_sidebar"),
  notesExpanded: rawKey("rb_notes_open"),
  /** First-party analytics: visitor id, visit session (JSON), and the "internal traffic" flag. */
  visitorId: rawKey("rb_vid"),
  visitSession: rawKey("rb_session"),
  internalTraffic: rawKey("rb_internal"),
} as const;
