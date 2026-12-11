// Low-level, browser-only access to localStorage for the whole app. Nothing else should touch
// window.localStorage directly: every key is declared in ./keys.ts and read or written through here.
//
// Layout of what we store
//   rb:<schema>:d:<name>[:<param>]          device data (preferences, last session, …)
//   rb:<schema>:u:<userId>:<name>[:<param>] data that belongs to one signed-in person (their feed, counts, …)
//
// Each value is an envelope { v, t, e?, d }: the key's own version, when it was saved, when it expires, and
// the data. Reads ignore entries from another version, past their expiry or that fail validation, so changing
// a type only needs a version bump. Raising SCHEMA drops everything the app has stored at once.
//
// Storage is an enhancement, never a requirement: private browsing, a full disk or a blocked API all fall back
// to "nothing stored" without throwing.

import type { RawKey, StorageKey } from "./keys";

const PREFIX = "rb";
const SCHEMA = 1;
const ROOT = `${PREFIX}:${SCHEMA}:`;

type Envelope<T> = { v: number; t: number; e?: number; d: T };

// ---- Availability ------------------------------------------------------------------------------------

let available: boolean | null = null;

function backend(): Storage | null {
  if (typeof window === "undefined") return null;
  if (available === null) {
    try {
      const probe = `${PREFIX}:probe`;
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      available = true;
    } catch {
      available = false;
    }
  }
  return available ? window.localStorage : null;
}

// ---- Who the user-scoped keys belong to -------------------------------------------------------------

let currentUser: string | null = null;

/**
 * Sets whose data user-scoped keys read and write. Null while signed out: those keys then read as empty.
 * Pass `silent` when calling during a render (nothing subscribed may be updated then).
 */
export function setStorageUser(id: string | null, { silent = false } = {}) {
  if (id === currentUser) return;
  currentUser = id;
  memo.clear();
  if (!silent) notifyAll();
}

export function storageUser() {
  return currentUser;
}

// ---- Keys --------------------------------------------------------------------------------------------

// Params are user input (search text, topic names), so they're encoded to keep ':' as the only separator.
function fullKey(key: StorageKey<unknown>, param?: string): string | null {
  const tail = param === undefined ? key.name : `${key.name}:${encodeURIComponent(param)}`;
  if (key.scope === "device") return `${ROOT}d:${tail}`;
  return currentUser ? `${ROOT}u:${currentUser}:${tail}` : null;
}

function familyPrefix(key: StorageKey<unknown>): string | null {
  const head = fullKey(key);
  return head ? `${head}:` : null;
}

// ---- Change notifications (this tab and others) -----------------------------------------------------

const listeners = new Map<string, Set<() => void>>();
const globalListeners = new Set<() => void>();

function notify(k: string) {
  listeners.get(k)?.forEach((l) => l());
  globalListeners.forEach((l) => l());
}

function notifyAll() {
  listeners.forEach((set) => set.forEach((l) => l()));
  globalListeners.forEach((l) => l());
}

let crossTabBound = false;
function bindCrossTab() {
  if (crossTabBound || typeof window === "undefined") return;
  crossTabBound = true;
  window.addEventListener("storage", (e) => {
    if (e.storageArea && e.storageArea !== window.localStorage) return;
    if (e.key === null) {
      memo.clear();
      notifyAll();
    } else if (e.key.startsWith(`${PREFIX}:`)) {
      memo.delete(e.key);
      notify(e.key);
    }
  });
}

/** Calls `cb` when the value under `key` (with `param`) changes here or in another tab. */
export function subscribe(key: StorageKey<unknown>, param: string | undefined, cb: () => void) {
  bindCrossTab();
  // The full key depends on the signed-in user, so listen to everything and let the snapshot decide.
  if (key.scope === "user") {
    globalListeners.add(cb);
    return () => {
      globalListeners.delete(cb);
    };
  }
  const k = fullKey(key, param)!;
  let set = listeners.get(k);
  if (!set) listeners.set(k, (set = new Set()));
  set.add(cb);
  return () => {
    set!.delete(cb);
  };
}

// ---- Reading -----------------------------------------------------------------------------------------

// Parsed values by full key, reused while the stored string is unchanged so React sees a stable snapshot.
const memo = new Map<string, { raw: string | null; value: unknown; exp?: number }>();

function decode<T>(key: StorageKey<T>, raw: string | null): { value: T | null; exp?: number } {
  if (raw === null) return { value: null };
  try {
    const env = JSON.parse(raw) as Envelope<unknown>;
    if (!env || typeof env !== "object" || env.v !== key.version || typeof env.t !== "number") return { value: null };
    if (env.e !== undefined && env.e <= Date.now()) return { value: null };
    if (key.validate && !key.validate(env.d)) return { value: null };
    return { value: env.d as T, exp: env.e };
  } catch {
    return { value: null };
  }
}

/** The stored value, or null if there is none, it expired, or it's from an older version. */
export function read<T>(key: StorageKey<T>, param?: string): T | null {
  const store = backend();
  const k = fullKey(key, param);
  if (!store || !k) return null;
  let raw: string | null = null;
  try {
    raw = store.getItem(k);
  } catch {
    return null;
  }
  const hit = memo.get(k);
  if (hit && hit.raw === raw) {
    // Expiry can pass while the string stays the same.
    if (hit.exp !== undefined && hit.exp <= Date.now()) return null;
    return hit.value as T | null;
  }
  const { value, exp } = decode(key, raw);
  memo.set(k, { raw, value, exp });
  return value;
}

/** When the value was saved (ms since epoch), or null. Useful to decide whether a cache is worth refreshing. */
export function savedAt(key: StorageKey<unknown>, param?: string): number | null {
  const store = backend();
  const k = fullKey(key, param);
  if (!store || !k) return null;
  try {
    const raw = store.getItem(k);
    return raw ? ((JSON.parse(raw) as Envelope<unknown>).t ?? null) : null;
  } catch {
    return null;
  }
}

// ---- Writing -----------------------------------------------------------------------------------------

function isQuotaError(err: unknown) {
  return err instanceof DOMException && (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || err.code === 22);
}

/** Saves `value` under `key`. Returns false if it couldn't be stored (no storage, signed out, or no room). */
export function write<T>(key: StorageKey<T>, value: T, param?: string): boolean {
  const store = backend();
  const k = fullKey(key, param);
  if (!store || !k) return false;
  const now = Date.now();
  const env: Envelope<T> = { v: key.version, t: now, d: value };
  if (key.ttl) env.e = now + key.ttl;
  let raw: string;
  try {
    raw = JSON.stringify(env);
  } catch {
    return false;
  }
  if (key.maxBytes && raw.length > key.maxBytes) return false;
  try {
    store.setItem(k, raw);
  } catch (err) {
    if (!isQuotaError(err)) return false;
    // Out of room: drop what's stale, then the oldest cached entries, and try once more.
    sweep({ aggressive: true });
    try {
      store.setItem(k, raw);
    } catch {
      return false;
    }
  }
  memo.set(k, { raw, value, exp: env.e });
  if (key.maxEntries && param !== undefined) trimFamily(key);
  notify(k);
  return true;
}

export function remove(key: StorageKey<unknown>, param?: string) {
  const store = backend();
  const k = fullKey(key, param);
  if (!store || !k) return;
  try {
    store.removeItem(k);
  } catch {}
  memo.delete(k);
  notify(k);
}

/** Updates the stored value in place; `fn` gets null when nothing valid is stored. */
export function update<T>(key: StorageKey<T>, fn: (prev: T | null) => T | null, param?: string) {
  const next = fn(read(key, param));
  if (next === null) remove(key, param);
  else write(key, next, param);
}

// Keeps only the newest `maxEntries` values of a parameterized key (say, the last few feed lists).
function trimFamily(key: StorageKey<unknown>) {
  const store = backend();
  const prefix = familyPrefix(key);
  if (!store || !prefix || !key.maxEntries) return;
  const entries: { k: string; t: number }[] = [];
  for (const k of keysOf(store)) {
    if (!k.startsWith(prefix)) continue;
    entries.push({ k, t: stampOf(store, k) });
  }
  if (entries.length <= key.maxEntries) return;
  entries.sort((a, b) => b.t - a.t);
  for (const { k } of entries.slice(key.maxEntries)) {
    try {
      store.removeItem(k);
    } catch {}
    memo.delete(k);
  }
}

function keysOf(store: Storage): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k) out.push(k);
    }
  } catch {}
  return out;
}

function stampOf(store: Storage, k: string): number {
  try {
    return (JSON.parse(store.getItem(k) || "{}") as Envelope<unknown>).t || 0;
  } catch {
    return 0;
  }
}

// ---- Housekeeping ------------------------------------------------------------------------------------

/**
 * Removes entries from older schemas, unreadable or expired ones, and other people's data. With
 * `aggressive`, also the older half of what's left in the user caches, to make room when storage is full.
 */
export function sweep({ aggressive = false } = {}) {
  const store = backend();
  if (!store) return;
  const now = Date.now();
  const cached: { k: string; t: number }[] = [];
  for (const k of keysOf(store)) {
    if (!k.startsWith(`${PREFIX}:`) || k === `${PREFIX}:probe`) continue;
    let drop = !k.startsWith(ROOT);
    if (!drop) {
      try {
        const env = JSON.parse(store.getItem(k) || "null") as Envelope<unknown> | null;
        if (!env || typeof env.t !== "number" || (env.e !== undefined && env.e <= now)) drop = true;
        else if (k.startsWith(`${ROOT}u:`)) {
          if (!currentUser || !k.startsWith(`${ROOT}u:${currentUser}:`)) drop = true;
          else cached.push({ k, t: env.t });
        }
      } catch {
        drop = true;
      }
    }
    if (drop) {
      try {
        store.removeItem(k);
      } catch {}
      memo.delete(k);
    }
  }
  if (aggressive && cached.length) {
    cached.sort((a, b) => a.t - b.t);
    for (const { k } of cached.slice(0, Math.ceil(cached.length / 2))) {
      try {
        store.removeItem(k);
      } catch {}
      memo.delete(k);
    }
  }
}

/** Forgets everything stored for signed-in people on this device. Run on sign-out. */
export function purgeUserData() {
  const store = backend();
  if (!store) return;
  for (const k of keysOf(store)) {
    if (k.startsWith(`${ROOT}u:`)) {
      try {
        store.removeItem(k);
      } catch {}
    }
  }
  memo.clear();
  notifyAll();
}

// ---- Raw keys ----------------------------------------------------------------------------------------
// A few older preferences are plain strings under fixed names, because an inline script reads them before the
// page loads (the theme) or because renaming them would reset what people already chose. They're still
// declared in the registry and go through these helpers.

export function readRaw(key: RawKey): string | null {
  const store = backend();
  if (!store) return null;
  try {
    return store.getItem(key.name);
  } catch {
    return null;
  }
}

export function writeRaw(key: RawKey, value: string | null) {
  const store = backend();
  if (!store) return;
  try {
    if (value === null) store.removeItem(key.name);
    else store.setItem(key.name, value);
  } catch {}
  rawListeners.get(key.name)?.forEach((l) => l());
}

const rawListeners = new Map<string, Set<() => void>>();

export function subscribeRaw(key: RawKey, cb: () => void) {
  let set = rawListeners.get(key.name);
  if (!set) rawListeners.set(key.name, (set = new Set()));
  set.add(cb);
  const onStorage = (e: StorageEvent) => e.key === key.name && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    set!.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
