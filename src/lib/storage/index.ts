// The app's one entry point to localStorage. See engine.ts for how values are laid out and kept tidy, and
// keys.ts for the list of everything stored.
//
//   import { storage, KEYS } from "@/lib/storage";
//   storage.get(KEYS.feedMe);                       // { id } | null
//   storage.set(KEYS.unreadMessages, 3);
//   storage.get(KEYS.feedFirstPage, "sort=new");    // one entry per list
//
// In components, prefer the hooks in "@/lib/storage/react" (useStored, useStoredState), which are safe to
// use during server rendering and hydration.

import {
  purgeUserData,
  read,
  readRaw,
  remove,
  savedAt,
  setStorageUser,
  storageUser,
  subscribe,
  sweep,
  update,
  write,
  writeRaw,
} from "./engine";

export { KEYS, RAW_KEYS } from "./keys";
export type { FeedPage, PostJobDraft, RawKey, StorageKey, StorageScope } from "./keys";

export const storage = {
  get: read,
  set: write,
  update,
  remove,
  savedAt,
  subscribe,
  getRaw: readRaw,
  setRaw: writeRaw,
  /** Scopes user keys to this person (null when signed out). */
  setUser: setStorageUser,
  user: storageUser,
  /** Clears every signed-in person's data on this device. */
  purgeUserData,
  /** Removes stale, expired and foreign entries. Cheap; run once per visit when the browser is idle. */
  sweep,
};
