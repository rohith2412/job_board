"use client";

import Link from "next/link";
import { HASHTAG, hashtagHref } from "@/lib/hashtags";
import { splitLinks } from "@/lib/links";

// Plain text with #hashtags turned into links to every post using them.
function withHashtags(text: string, keyPrefix: string) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(HASHTAG)) {
    const start = m.index + m[1].length;
    if (start > last) out.push(text.slice(last, start));
    const tag = m[2];
    out.push(
      <Link
        key={`${keyPrefix}-${start}`}
        href={hashtagHref(tag.toLowerCase())}
        onClick={(e) => e.stopPropagation()}
        className="font-medium text-[#1d9bf0] hover:underline"
      >
        #{tag}
      </Link>
    );
    last = start + tag.length + 1;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Post text with line breaks kept, links and #hashtags made clickable. Text is rendered as React text, never as HTML.
export default function RichText({ text, className = "" }: { text: string; className?: string }) {
  const parts = splitLinks(String(text ?? ""));
  return (
    <p className={`whitespace-pre-wrap break-words ${className}`}>
      {parts.map((part, i) => {
        if (!("href" in part)) return withHashtags(part.text, String(i));
        const shown = part.link.replace(/^https?:\/\/(www\.)?/i, "");
        return (
          <a
            key={i}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            onClick={(e) => e.stopPropagation()}
            className="font-medium text-[#1d9bf0] underline-offset-2 hover:underline"
          >
            {shown.length > 60 ? `${shown.slice(0, 60)}…` : shown}
          </a>
        );
      })}
    </p>
  );
}
