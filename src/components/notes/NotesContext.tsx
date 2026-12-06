"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import type { JSONContent } from "@tiptap/core";
import type { NoteSummary } from "@/lib/notes";

// Settings changed from the page menu and share panel; saved at once.
export type NoteSettings = Partial<Pick<NoteSummary, "favorite" | "fullWidth" | "font" | "smallText" | "cover" | "icon" | "board">> & { shared?: boolean };

type NewPage = { parent?: string | null; title?: string; icon?: string; cover?: string; content?: JSONContent; board?: boolean };

type NotesState = {
  notes: NoteSummary[] | null;
  failed: boolean;
  byId: Map<string, NoteSummary>;
  childrenOf: (id: string | null) => NoteSummary[];
  ancestorsOf: (id: string) => NoteSummary[];
  create: (page?: NewPage) => Promise<NoteSummary | null>;
  patchLocal: (id: string, patch: Partial<NoteSummary>) => void;
  update: (id: string, settings: NoteSettings) => Promise<NoteSummary | null>;
  move: (id: string, parent: string | null, order?: number) => Promise<string | null>;
  trash: (id: string) => Promise<boolean>;
  restore: (id: string) => Promise<boolean>;
  destroy: (id: string) => Promise<boolean>;
  reload: () => void;
  announce: () => void;
  toast: string | null;
  say: (message: string) => void;
};

const NotesContext = createContext<NotesState | null>(null);

export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) throw new Error("useNotes must be used inside NotesProvider");
  return ctx;
}

// The last list seen, so coming back to Notes draws the sidebar at once while it refreshes.
let lastNotes: NoteSummary[] | null = null;

// Other tabs with Notes open hear about new, renamed, moved and deleted pages, so their sidebars stay current.
const CHANNEL = "rb-notes";

const json = (r: Response) => (r.ok ? r.json() : r.json().catch(() => null).then((d) => Promise.reject(new Error(d?.error || "Something went wrong"))));

const patchJson = (id: string, body: unknown) =>
  fetch(`/api/notes/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(json);

// Holds the list of pages for the sidebar and the open page, and the actions that change it.
export function NotesProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [notes, setNotesState] = useState<NoteSummary[] | null>(lastNotes);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const announce = useCallback(() => channel.current?.postMessage("changed"), []);

  const say = useCallback((message: string) => setToast(message), []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const setNotes = useCallback(
    (update: (prev: NoteSummary[]) => NoteSummary[], broadcast = true) => {
      setNotesState((prev) => {
        const next = update(prev ?? []);
        lastNotes = next;
        return next;
      });
      if (broadcast) announce();
    },
    [announce]
  );

  const reload = useCallback(() => {
    fetch("/api/notes", { cache: "no-store" })
      .then(json)
      .then((d: { notes: NoteSummary[] }) => {
        lastNotes = d.notes;
        setNotesState(d.notes);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [status, reload]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(CHANNEL);
    let timer: number | undefined;
    // Titles change on every keystroke, so a burst of messages becomes one reload.
    ch.onmessage = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(reload, 400);
    };
    channel.current = ch;
    return () => {
      window.clearTimeout(timer);
      ch.close();
      channel.current = null;
    };
  }, [reload]);

  const byId = useMemo(() => new Map((notes ?? []).map((n) => [n.id, n])), [notes]);

  const childrenOf = useCallback(
    (id: string | null) => (notes ?? []).filter((n) => n.parent === id && !n.trashedAt).sort((a, b) => a.order - b.order),
    [notes]
  );

  const ancestorsOf = useCallback(
    (id: string) => {
      const out: NoteSummary[] = [];
      let cur = byId.get(id);
      while (cur?.parent && out.length < 50) {
        const parent = byId.get(cur.parent);
        if (!parent) break;
        out.unshift(parent);
        cur = parent;
      }
      return out;
    },
    [byId]
  );

  const create = useCallback(
    async (page: NewPage = {}) => {
      try {
        const d = (await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parent: page.parent ?? null, title: page.title, icon: page.icon, cover: page.cover, content: page.content, board: page.board }),
        }).then(json)) as { note: NoteSummary };
        setNotes((prev) => [...prev, d.note]);
        return d.note;
      } catch (e) {
        say(e instanceof Error ? e.message : "Couldn't create the page");
        return null;
      }
    },
    [setNotes, say]
  );

  // Local only: the change is announced to other tabs once it's saved.
  const patchLocal = useCallback((id: string, patch: Partial<NoteSummary>) => setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)), false), [setNotes]);

  const update = useCallback(
    async (id: string, settings: NoteSettings) => {
      const { shared, ...local } = settings;
      if (Object.keys(local).length) patchLocal(id, local);
      try {
        const d = (await patchJson(id, settings)) as { note: NoteSummary };
        setNotes((prev) => prev.map((n) => (n.id === id ? d.note : n)));
        return d.note;
      } catch (e) {
        say(e instanceof Error ? e.message : "Couldn't save that change");
        if (shared === undefined) reload();
        return null;
      }
    },
    [patchLocal, setNotes, say, reload]
  );

  const move = useCallback(
    async (id: string, parent: string | null, order?: number) => {
      // Shown at once; put back if the server refuses.
      patchLocal(id, { parent, ...(order !== undefined ? { order } : {}) });
      try {
        const d = (await patchJson(id, { parent, ...(order !== undefined ? { order } : {}) })) as { note: NoteSummary };
        setNotes((prev) => prev.map((n) => (n.id === id ? d.note : n)));
        return null;
      } catch (e) {
        reload();
        const message = e instanceof Error ? e.message : "Couldn't move the page";
        say(message);
        return message;
      }
    },
    [patchLocal, setNotes, reload, say]
  );

  const trash = useCallback(
    async (id: string) => {
      try {
        const d = (await fetch(`/api/notes/${id}`, { method: "DELETE" }).then(json)) as { trashed: string[]; trashedAt: string };
        const gone = new Set(d.trashed);
        setNotes((prev) => prev.map((n) => (gone.has(n.id) ? { ...n, trashedAt: d.trashedAt } : n)));
        say("Moved to the trash");
        return true;
      } catch {
        say("Couldn't delete the page");
        return false;
      }
    },
    [setNotes, say]
  );

  const restore = useCallback(
    async (id: string) => {
      try {
        const d = (await patchJson(id, { trashed: false })) as { restored: NoteSummary[] };
        const back = new Map(d.restored.map((n) => [n.id, n]));
        setNotes((prev) => prev.map((n) => back.get(n.id) ?? n));
        say("Page restored");
        return true;
      } catch {
        say("Couldn't restore the page");
        return false;
      }
    },
    [setNotes, say]
  );

  const destroy = useCallback(
    async (id: string) => {
      try {
        const d = (await fetch(`/api/notes/${id}`, { method: "DELETE" }).then(json)) as { deleted: string[] };
        const gone = new Set(d.deleted);
        setNotes((prev) => prev.filter((n) => !gone.has(n.id)));
        return true;
      } catch {
        say("Couldn't delete the page");
        return false;
      }
    },
    [setNotes, say]
  );

  const value = useMemo(
    () => ({ notes, failed, byId, childrenOf, ancestorsOf, create, patchLocal, update, move, trash, restore, destroy, reload, announce, toast, say }),
    [notes, failed, byId, childrenOf, ancestorsOf, create, patchLocal, update, move, trash, restore, destroy, reload, announce, toast, say]
  );
  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}
