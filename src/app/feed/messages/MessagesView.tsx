"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PublicUser } from "@/lib/social";
import type { ConversationSummary, PublicMessage } from "@/lib/messages";
import Avatar from "@/components/feed/Avatar";
import AuthorBadge from "@/components/feed/AuthorBadge";
import { timeAgo } from "@/components/feed/time";
import { useNow } from "@/components/feed/useNow";
import { MESSAGES_READ_EVENT } from "@/components/feed/menu";

const MAX = 1000;

// The chat fills exactly the space between the site header and, on phones, the bottom tab bar, so the
// message box is never hidden. Both are measured, since their heights change with screen size.
function useScreenHeight() {
  const [height, setHeight] = useState<string>("calc(100dvh - var(--header-h))");
  useLayoutEffect(() => {
    const header = document.querySelector("header");
    const bar = [...document.querySelectorAll<HTMLElement>("nav[aria-label=Feed]")].find((n) => getComputedStyle(n).position === "fixed");
    const measure = () => {
      const top = header?.getBoundingClientRect().height ?? 0;
      const bottom = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().height : 0;
      setHeight(`calc(100dvh - ${Math.round(top + bottom)}px)`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (header) ro.observe(header);
    if (bar) ro.observe(bar);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return height;
}

type Inbox = { conversations: ConversationSummary[]; contacts: PublicUser[] };

// Inbox on the left, the open chat on the right. On phones only one shows at a time.
export default function MessagesView({ activeId }: { activeId: string | null }) {
  const { status } = useSession();
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const height = useScreenHeight();

  const loadInbox = useCallback(() => {
    fetch("/api/messages", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setInbox({ conversations: d.conversations, contacts: d.contacts }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    loadInbox();
    const id = window.setInterval(() => document.visibilityState === "visible" && loadInbox(), 15_000);
    window.addEventListener("focus", loadInbox);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", loadInbox);
    };
  }, [status, loadInbox]);

  if (status === "unauthenticated") {
    return (
      <main className="px-6 py-20 text-center">
        <h1 className="text-xl font-extrabold">Messages</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">Sign in to chat with people you follow back.</p>
        <Link href="/login?callbackUrl=/feed/messages" className="mt-5 inline-block rounded-full bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-black">
          Sign in
        </Link>
      </main>
    );
  }

  return (
    <main data-chat-screen className="flex" style={{ height }}>
      {/* Chats fill the screen like an app, so the site footer is left out under them. */}
      <style>{"body:has([data-chat-screen]) > footer { display: none; }"}</style>
      <section aria-label="Chats" className={`w-full min-w-0 shrink-0 flex-col border-gray-100 dark:border-zinc-800 sm:flex sm:w-[300px] sm:border-r ${activeId ? "hidden" : "flex"}`}>
        <div className="border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
          <h1 className="text-xl font-extrabold">Messages</h1>
        </div>
        <InboxList inbox={inbox} activeId={activeId} />
      </section>
      <section aria-label="Chat" className={`min-w-0 flex-1 flex-col ${activeId ? "flex" : "hidden sm:flex"}`}>
        {activeId ? (
          <ChatThread key={activeId} userId={activeId} onChange={loadInbox} />
        ) : (
          <div className="m-auto max-w-xs px-6 text-center">
            <p className="text-lg font-bold">Your messages</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Pick a chat, or start one with someone you follow who follows you back.</p>
          </div>
        )}
      </section>
    </main>
  );
}

function InboxList({ inbox, activeId }: { inbox: Inbox | null; activeId: string | null }) {
  const now = useNow();
  if (!inbox) {
    return (
      <div className="flex justify-center py-10">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
      </div>
    );
  }
  const { conversations, contacts } = inbox;
  const row = (active: boolean) =>
    `flex items-center gap-3 px-4 py-3 transition-colors ${active ? "bg-gray-100 dark:bg-white/10" : "hover:bg-gray-50 dark:hover:bg-white/[0.04]"}`;

  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.length > 0 && (
        <ul>
          {conversations.map((c) => (
            <li key={c.id}>
              <Link href={`/feed/messages/${c.user.id}`} className={row(c.user.id === activeId)}>
                <Avatar name={c.user.name} image={c.user.image} size={44} official={c.user.official} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`truncate text-[15px] ${c.unread ? "font-bold" : "font-semibold"}`}>{c.user.name}</span>
                    {c.lastMessage && <span className="shrink-0 text-xs text-gray-400 dark:text-zinc-500">{now ? timeAgo(c.lastMessage.at, now) : ""}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <p className={`truncate text-sm ${c.unread ? "font-semibold text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-400"}`}>
                      {c.lastMessage ? `${c.lastMessage.mine ? "You: " : ""}${c.lastMessage.text}` : ""}
                    </p>
                    {c.unread && <span className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-[#1d9bf0]" aria-label="Unread" />}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {contacts.length > 0 && (
        <>
          <p className="px-4 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">Start a chat</p>
          <ul>
            {contacts.map((u) => (
              <li key={u.id}>
                <Link href={`/feed/messages/${u.id}`} className={row(u.id === activeId)}>
                  <Avatar name={u.name} image={u.image} size={40} official={u.official} />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{u.name}</p>
                    {u.bio && <p className="truncate text-sm text-gray-500 dark:text-zinc-400">{u.bio}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {!conversations.length && !contacts.length && (
        <div className="px-6 py-12 text-center">
          <p className="font-semibold">No chats yet</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">You can message people who follow you and who you follow back.</p>
        </div>
      )}
    </div>
  );
}

type Chat = { user: PublicUser; canMessage: boolean; notice: string | null; messages: (PublicMessage & { pending?: boolean })[]; more: boolean };

function ChatThread({ userId, onChange }: { userId: string; onChange: () => void }) {
  const [chat, setChat] = useState<Chat | null>(null);
  const [missing, setMissing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loadingOlder, setLoadingOlder] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const lastId = useRef<string | null>(null);

  // Keeps the newest message in view, unless you've scrolled up to read older ones.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [chat?.messages.length]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/messages/${userId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Chat) => {
        if (cancelled) return;
        stick.current = true;
        lastId.current = d.messages.at(-1)?.id ?? null;
        setChat(d);
        window.dispatchEvent(new Event(MESSAGES_READ_EVENT));
        onChange();
      })
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
    };
  }, [userId, onChange]);

  // New messages arrive by checking every few seconds while the chat is on screen.
  useEffect(() => {
    if (!chat) return;
    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      const res = await fetch(`/api/messages/${userId}${lastId.current ? `?after=${lastId.current}` : ""}`, { cache: "no-store" }).catch(() => null);
      if (!res?.ok) return;
      const d: Chat = await res.json();
      setChat((c) => {
        if (!c) return c;
        const have = new Set(c.messages.map((m) => m.id));
        const fresh = d.messages.filter((m) => !have.has(m.id));
        if (fresh.length) lastId.current = fresh.at(-1)!.id;
        if (!fresh.length && c.canMessage === d.canMessage) return c;
        return { ...c, canMessage: d.canMessage, notice: d.notice, messages: [...c.messages, ...fresh] };
      });
      if (d.messages.some((m) => !m.mine)) {
        window.dispatchEvent(new Event(MESSAGES_READ_EVENT));
        onChange();
      }
    };
    const id = window.setInterval(poll, 3000);
    return () => window.clearInterval(id);
  }, [chat, userId, onChange]);

  async function loadOlder() {
    if (!chat?.messages.length || loadingOlder) return;
    setLoadingOlder(true);
    const el = scroller.current;
    const fromBottom = el ? el.scrollHeight - el.scrollTop : 0;
    const res = await fetch(`/api/messages/${userId}?before=${chat.messages[0].id}`, { cache: "no-store" }).catch(() => null);
    if (res?.ok) {
      const d: Chat = await res.json();
      stick.current = false;
      setChat((c) => (c ? { ...c, more: d.more, messages: [...d.messages, ...c.messages] } : c));
      requestAnimationFrame(() => el && (el.scrollTop = el.scrollHeight - fromBottom));
    }
    setLoadingOlder(false);
  }

  async function send() {
    const text = draft.replace(/\s+$/, "");
    if (!text.trim() || !chat || text.length > MAX) return;
    const temp = `temp-${Date.now()}`;
    stick.current = true;
    setError("");
    setDraft("");
    if (box.current) box.current.style.height = "";
    setChat((c) => (c ? { ...c, messages: [...c.messages, { id: temp, text, mine: true, createdAt: new Date().toISOString(), pending: true }] } : c));
    const res = await fetch(`/api/messages/${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setChat((c) => (c ? { ...c, messages: c.messages.filter((m) => m.id !== temp), ...(res?.status === 403 ? { canMessage: false, notice: data.error } : {}) } : c));
      setDraft(text);
      setError(data.error || "Couldn't send. Check your connection and try again.");
      return;
    }
    lastId.current = data.message.id;
    setChat((c) => (c ? { ...c, messages: c.messages.map((m) => (m.id === temp ? data.message : m)) } : c));
    onChange();
  }

  if (missing) {
    return (
      <div className="m-auto px-6 text-center">
        <p className="font-semibold">This chat isn&apos;t available</p>
        <Link href="/feed/messages" className="mt-3 inline-block text-sm font-semibold text-[#1d9bf0] hover:underline">
          Back to messages
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b border-gray-100 px-3 py-2.5 dark:border-zinc-800">
        <Link href="/feed/messages" aria-label="Back to messages" className="rounded-full p-1.5 text-gray-600 hover:bg-gray-100 sm:hidden dark:text-zinc-300 dark:hover:bg-white/10">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </Link>
        {chat && (
          <Link href={`/feed/u/${chat.user.id}`} className="flex min-w-0 items-center gap-3 rounded-full pr-3 hover:opacity-80">
            <Avatar name={chat.user.name} image={chat.user.image} size={36} official={chat.user.official} />
            <span className="flex min-w-0 items-center gap-1">
              <span className="truncate font-bold">{chat.user.name}</span>
              <AuthorBadge user={chat.user} />
            </span>
          </Link>
        )}
      </div>

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4"
      >
        {!chat ? (
          <div className="flex justify-center py-10">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
          </div>
        ) : (
          <>
            {chat.more && (
              <div className="mb-3 flex justify-center">
                <button onClick={loadOlder} disabled={loadingOlder} className="rounded-full px-3 py-1 text-sm font-semibold text-[#1d9bf0] hover:bg-[#1d9bf0]/10 cursor-pointer disabled:opacity-50">
                  {loadingOlder ? "Loading…" : "Load earlier messages"}
                </button>
              </div>
            )}
            {chat.messages.length === 0 && (
              <div className="py-10 text-center">
                <div className="flex justify-center">
                  <Avatar name={chat.user.name} image={chat.user.image} size={64} official={chat.user.official} />
                </div>
                <p className="mt-3 font-bold">{chat.user.name}</p>
                {chat.user.bio && <p className="mt-0.5 text-sm text-gray-500 dark:text-zinc-400">{chat.user.bio}</p>}
                <p className="mt-3 text-sm text-gray-500 dark:text-zinc-400">{chat.canMessage ? "Say hi 👋" : ""}</p>
              </div>
            )}
            <Bubbles messages={chat.messages} />
          </>
        )}
      </div>

      {chat &&
        (chat.canMessage ? (
          <div className="border-t border-gray-100 px-3 pt-2.5 pb-3 dark:border-zinc-800">
            {error && <p role="alert" className="mb-1.5 px-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex items-end gap-2">
              <textarea
                ref={box}
                rows={1}
                value={draft}
                maxLength={MAX}
                onChange={(e) => {
                  setDraft(e.target.value);
                  e.target.style.height = "";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
                  e.target.style.overflowY = e.target.scrollHeight > 160 ? "auto" : "hidden";
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Write a message"
                aria-label={`Message ${chat.user.name}`}
                className="block max-h-40 min-w-0 flex-1 resize-none overflow-y-hidden rounded-3xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-[15px] leading-snug text-gray-900 focus:border-gray-300 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-700 dark:focus:bg-white/[0.06]"
              />
              <button
                type="button"
                onClick={send}
                disabled={!draft.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1d9bf0] text-white transition-colors hover:bg-[#1a8cd8] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="border-t border-gray-100 px-4 py-4 text-center text-sm text-gray-500 dark:border-zinc-800 dark:text-zinc-400">
            {chat.notice}{" "}
            <Link href={`/feed/u/${chat.user.id}`} className="font-semibold text-[#1d9bf0] hover:underline">
              View profile
            </Link>
          </div>
        ))}
    </>
  );
}

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}) });
};
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// Messages grouped by day; the time shows under the last message of each run from one person.
function Bubbles({ messages }: { messages: (PublicMessage & { pending?: boolean })[] }) {
  return (
    <ol className="flex flex-col gap-1">
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const next = messages[i + 1];
        const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
        const endOfRun = !next || next.mine !== m.mine || new Date(next.createdAt).getTime() - new Date(m.createdAt).getTime() > 5 * 60_000;
        return (
          <li key={m.id} className="flex flex-col">
            {newDay && <p className="my-3 text-center text-xs font-semibold text-gray-400 dark:text-zinc-500">{dayLabel(m.createdAt)}</p>}
            <div
              className={`max-w-[78%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2 text-[15px] leading-snug ${
                m.mine ? "self-end rounded-br-lg bg-[#1d9bf0] text-white" : "self-start rounded-bl-lg bg-gray-100 text-gray-900 dark:bg-zinc-800 dark:text-zinc-100"
              } ${m.pending ? "opacity-60" : ""}`}
            >
              <Linked text={m.text} />
            </div>
            {endOfRun && (
              <span className={`mt-1 mb-2 px-2 text-[11px] text-gray-400 dark:text-zinc-500 ${m.mine ? "self-end" : "self-start"}`}>
                {m.pending ? "Sending…" : clock(m.createdAt)}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// Message text with links made clickable. Rendered as React text, never as HTML.
function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">
            {part}
          </a>
        ) : (
          part
        )
      )}
    </>
  );
}
