"use client";

import {
  SessionProvider as NextAuthSessionProvider,
  SessionContext,
  useSession,
} from "next-auth/react";
import type { Session } from "next-auth";
import { useEffect, useState } from "react";
import { KEYS, storage } from "@/lib/storage";
import { useHydrated } from "@/lib/storage/react";

const fallbackSession = {
  data: null,
  status: "loading" as const,
  update: async () => null,
};

// Same person with the same details, so there's nothing to re-render.
function sameSession(a: Session | null, b: Session | null) {
  if (!a || !b) return a === b;
  return a.user?.id === b.user?.id && a.user?.name === b.user?.name && a.user?.image === b.user?.image && a.user?.email === b.user?.email;
}

// The last session this browser saw, unless it has run out.
function cachedSession(): Session | undefined {
  const s = storage.get(KEYS.session);
  return s && Date.parse(s.expires) > Date.now() ? s : undefined;
}

// Server render and hydration show the signed-out-or-loading state as before; right after, the provider starts
// from the session this browser saw last, so headers, feeds and menus render signed in without waiting for
// a round trip. The session is then checked in the background and swapped in if it changed.
export default function SessionProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  if (!hydrated) {
    return <SessionContext.Provider value={fallbackSession}>{children}</SessionContext.Provider>;
  }
  return <CachedSessionProvider>{children}</CachedSessionProvider>;
}

function CachedSessionProvider({ children }: { children: React.ReactNode }) {
  const [boot, setBoot] = useState<{ epoch: number; session: Session | null | undefined }>(() => {
    const session = cachedSession();
    // User-scoped storage (cached feed, counts) belongs to this person from the first render.
    storage.setUser(session?.user?.id ?? null, { silent: true });
    return { epoch: 0, session };
  });

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => storage.sweep());
  }, []);

  // Started from a cached session: confirm it. (Without one, next-auth fetches it itself.)
  useEffect(() => {
    if (boot.epoch !== 0 || boot.session === undefined) return;
    const started = boot.session;
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: Session | Record<string, never>) => {
        if (cancelled) return;
        const live = data && "user" in data && data.user ? (data as Session) : null;
        if (sameSession(started, live)) return;
        // Signed out elsewhere, expired, or a different account: restart from the real session.
        setBoot((b) => ({ epoch: b.epoch + 1, session: live }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [boot]);

  return (
    <NextAuthSessionProvider key={boot.epoch} session={boot.session}>
      <SessionStorageSync />
      {children}
    </NextAuthSessionProvider>
  );
}

// Keeps the stored session and the owner of user-scoped storage in step with next-auth.
function SessionStorageSync() {
  const { data, status } = useSession();
  useEffect(() => {
    if (status === "authenticated" && data?.user?.id) {
      if (storage.user() && storage.user() !== data.user.id) storage.purgeUserData();
      storage.setUser(data.user.id);
      if (!sameSession(storage.get(KEYS.session), data)) storage.set(KEYS.session, data);
    } else if (status === "unauthenticated") {
      storage.remove(KEYS.session);
      storage.purgeUserData();
      storage.setUser(null);
    }
  }, [data, status]);
  return null;
}
