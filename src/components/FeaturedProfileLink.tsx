"use client";

import MenuRow from "@/components/MenuRow";
import { useEffect, useState } from "react";
import type { FeaturedStatus } from "@/app/api/featured-student/me/route";
import FeaturedManageControls from "@/components/FeaturedManageControls";

// The featured-profile item of the profile menu, with hide/remove controls for paid profiles.
export default function FeaturedProfileLink() {
  const [state, setState] = useState<FeaturedStatus | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/featured-student/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { status: "none" }))
      .catch(() => ({ status: "none" }))
      .then((data: FeaturedStatus) => {
        if (!cancelled) setState(data);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!state) {
    return <div className="mx-2 my-1 h-11 animate-pulse rounded-xl bg-gray-100 dark:bg-white/10" aria-hidden="true" />;
  }

  const until =
    state.status === "none"
      ? ""
      : new Date(state.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const content =
    state.status === "live"
      ? {
          href: state.href,
          title: "Your featured profile",
          body: `Live for recruiters until ${until}. View or edit it anytime.`,
          badge: "Live",
        }
      : state.status === "draft"
        ? {
            href: state.href,
            title: "Finish your featured profile",
            body: `You're paid up. Add your details to go live (until ${until}).`,
            badge: "Action needed",
          }
        : {
            href: "/featured",
            title: "Get featured",
            body: "Put your profile in front of recruiters for 30 days.",
            badge: "",
          };

  const hidden = state.status !== "none" && state.hidden;
  if (hidden) {
    content.badge = "Hidden";
    content.body = `Hidden from recruiters. Your paid period runs until ${until}.`;
  }

  return (
    <div className="flex flex-col">
      <MenuRow
        href={content.href}
        title={content.title}
        subtitle={content.body}
        icon={<path d="m12 2 3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2Z" />}
        badge={
          content.badge && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                content.badge === "Live"
                  ? "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
              }`}
            >
              {content.badge}
            </span>
          )
        }
      />
      {state.status !== "none" && (
        <FeaturedManageControls
          hidden={hidden}
          className="pl-14 [&>div]:justify-start"
          onHiddenChange={(next) => setState({ ...state, hidden: next })}
          onRemoved={() => {
            setState({ status: "none" });
            setMessage("Your featured profile was removed.");
          }}
        />
      )}
      {message && <p className="pl-14 text-xs text-gray-500 dark:text-zinc-400">{message}</p>}
    </div>
  );
}
