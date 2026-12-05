// Post text with line breaks kept and links made clickable. Text is rendered as React text, never as HTML.
export default function RichText({ text, className = "" }: { text: string; className?: string }) {
  const parts = String(text ?? "").split(/(https?:\/\/[^\s]+)/g);
  return (
    <p className={`whitespace-pre-wrap break-words ${className}`}>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            onClick={(e) => e.stopPropagation()}
            className="font-medium text-green-700 underline-offset-2 hover:underline dark:text-green-400"
          >
            {part.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)}
            {part.replace(/^https?:\/\/(www\.)?/, "").length > 60 ? "…" : ""}
          </a>
        ) : (
          part
        )
      )}
    </p>
  );
}
