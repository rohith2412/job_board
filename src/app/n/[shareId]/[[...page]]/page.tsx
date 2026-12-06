import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { JSONContent } from "@tiptap/core";
import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import type { ElementContent, RootContent } from "hast";
import { lowlight, noteExtensions } from "@/lib/notes-schema";
import { getSharedPage, type SharedLink } from "@/lib/shared-notes";
import DrawingPreview from "@/components/notes/drawing/DrawingPreview";

// Shared pages are read per request, so turning sharing off takes effect at once.
export const instant = false;

type Props = PageProps<"/n/[shareId]/[[...page]]">;

async function load({ params }: Props) {
  const { shareId, page } = await params;
  return getSharedPage(shareId, page?.[0]);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const data = await load(props);
  if (!data) return { title: "Page not found | Reblet", robots: { index: false } };
  const title = `${data.page.icon ? `${data.page.icon} ` : ""}${data.page.title || "Untitled"}`;
  const description = data.page.text.replace(/\s+/g, " ").slice(0, 180) || `A page by ${data.owner.name} on Reblet Notes.`;
  return {
    title: { absolute: `${title} | Reblet Notes` },
    description,
    // People share these with a link; search engines don't list them.
    robots: { index: false, follow: false },
    openGraph: { type: "article", siteName: "Reblet", title, description, ...(data.page.cover ? { images: [{ url: data.page.cover }] } : {}) },
    twitter: { card: data.page.cover ? "summary_large_image" : "summary", title, description },
  };
}

function Content({ doc, shareId, pages }: { doc: JSONContent; shareId: string; pages: Record<string, SharedLink> }) {
  return renderToReactElement({
    content: doc,
    extensions: noteExtensions(),
    options: {
      nodeMapping: {
        // Sub-pages link to their shared pages; a sub-page that's gone (or outside the shared page) is left out.
        pageLink: ({ node }) => {
          const link = pages[String(node.attrs.id)];
          if (!link) return null;
          return (
            <div data-type="page-link">
              <Link href={`/n/${shareId}/${link.id}`} className="page-link">
                <span aria-hidden="true" className="page-link-icon">
                  {link.icon || "📄"}
                </span>
                <span className="page-link-title">{link.title || "Untitled"}</span>
              </Link>
            </div>
          );
        },
        details: ({ node, children }) => (
          <details data-type="details" open={Boolean(node.attrs.open)}>
            {children}
          </details>
        ),
        callout: ({ node, children }) => (
          <div data-type="callout">
            <span className="callout-icon" aria-hidden="true">
              {typeof node.attrs.icon === "string" && node.attrs.icon ? node.attrs.icon : "💡"}
            </span>
            <div className="callout-body">{children}</div>
          </div>
        ),
        drawing: ({ node }) =>
          Array.isArray(node.attrs.elements) && node.attrs.elements.length ? (
            <div data-type="drawing">
              <div className="drawing-card">
                <DrawingPreview elements={node.attrs.elements} />
              </div>
            </div>
          ) : null,
        detailsSummary: ({ children }) => <summary>{children}</summary>,
        detailsContent: ({ children }) => <div data-type="detailsContent">{children}</div>,
        taskItem: ({ node, children }) => (
          <li data-type="taskItem" data-checked={node.attrs.checked ? "true" : "false"}>
            <label>
              <input type="checkbox" checked={Boolean(node.attrs.checked)} disabled readOnly />
            </label>
            <div>{children}</div>
          </li>
        ),
        codeBlock: ({ node }) => (
          <pre data-language={node.attrs.language}>
            <code className="hljs">{highlight(node.textContent, String(node.attrs.language ?? ""))}</code>
          </pre>
        ),
        image: ({ node }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={node.attrs.src} alt={node.attrs.alt ?? ""} width={node.attrs.width ?? undefined} loading="lazy" decoding="async" />
        ),
        video: ({ node }) => (
          <div data-type="video">
            <video src={node.attrs.src} controls preload="metadata" playsInline width={node.attrs.width ?? undefined} height={node.attrs.height ?? undefined} />
          </div>
        ),
      },
    },
  });
}

// Width ÷ height of a drawing as Excalidraw exports it (its shapes' outer edges, plus 20px around).
function drawingAspect(elements: unknown): number {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const e of Array.isArray(elements) ? elements : []) {
    const { x, y, width, height } = (e ?? {}) as { x?: unknown; y?: unknown; width?: unknown; height?: unknown };
    if (typeof x !== "number" || typeof y !== "number" || typeof width !== "number" || typeof height !== "number") continue;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + width);
    maxY = Math.max(maxY, y + height);
  }
  if (!Number.isFinite(minX)) return 16 / 9;
  const ratio = (maxX - minX + 40) / (maxY - minY + 40);
  return Math.min(Math.max(ratio, 0.3), 6);
}

// Colors code the way the editor does, on the server, so shared pages ship no highlighter.
function highlight(code: string, language: string): React.ReactNode {
  if (code.length > 20000) return code;
  try {
    const tree = lowlight.registered(language) ? lowlight.highlight(language, code) : lowlight.highlightAuto(code);
    return tree.children.map(toReact);
  } catch {
    return code;
  }
}

function toReact(node: RootContent | ElementContent, i: number): React.ReactNode {
  if (node.type === "text") return node.value;
  if (node.type !== "element") return null;
  const cls = node.properties.className;
  return (
    <span key={i} className={Array.isArray(cls) ? cls.join(" ") : undefined}>
      {node.children.map(toReact)}
    </span>
  );
}

export default async function SharedNotePage(props: Props) {
  const data = await load(props);
  if (!data) notFound();
  const { shareId } = await props.params;
  const { page, trail, pages, owner } = data;
  const font = page.font === "serif" ? "note-font-serif" : page.font === "mono" ? "note-font-mono" : "";
  const doc = (page.content as JSONContent | null) ?? { type: "doc", content: [] };

  // A drawing page is shown as the drawing alone, as large as the screen allows.
  if (page.board) {
    const elements = doc.content?.find((n) => n.type === "drawing")?.attrs?.elements ?? [];
    // The card keeps the drawing's shape and is as wide as the page allows, but never taller than the screen,
    // so the whole drawing is always in view. The shape comes from the shapes' outer edges plus the picture's margin.
    const aspect = drawingAspect(elements);
    const chrome = 56 + 24 + 48 + 24; // bar, outer margins, card padding, a little air
    return (
      <div
        className="flex min-h-dvh flex-col bg-[#f4f4f2] bg-[radial-gradient(rgba(15,20,25,0.07)_1px,transparent_1px)] [background-size:22px_22px] text-gray-900 dark:bg-[#0b0c0e] dark:bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] dark:text-zinc-100"
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}
      >
        <header className="flex h-14 shrink-0 items-center gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Reblet home" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/favicon.png" alt="" width={24} height={24} className="h-6 w-6 rounded-md" />
          </Link>
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-gray-300 dark:bg-zinc-700" />
          <h1 className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.01em]">{page.title || "Untitled drawing"}</h1>
          <span className="hidden shrink-0 items-center gap-1.5 text-[13px] text-gray-500 sm:flex dark:text-zinc-500">
            <span aria-hidden="true">·</span>
            {owner.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={owner.image} alt="" width={18} height={18} className="h-[18px] w-[18px] rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : null}
            {owner.name}
          </span>
          <Link href="/notes" className="ml-auto shrink-0 text-[13px] text-gray-400 transition-colors hover:text-gray-900 dark:text-zinc-500 dark:hover:text-white">
            Made with Reblet
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center px-3 pb-3 sm:px-6 sm:pb-6">
          <div className="w-full">
            <div
              style={{ width: `min(100%, 1800px, calc((100dvh - ${chrome}px) * ${aspect.toFixed(4)} + 48px))` }}
              className="mx-auto rounded-[22px] bg-white p-3 shadow-[0_1px_2px_rgba(15,20,25,0.06),0_24px_60px_-20px_rgba(15,20,25,0.18)] ring-1 ring-black/[0.06] sm:p-6 dark:bg-[#141619] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] dark:ring-white/[0.07]">
              <div style={{ aspectRatio: aspect }} className="w-full">
                <DrawingPreview elements={elements} fit />
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 dark:bg-[#0f1113] dark:text-zinc-100" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}>
      <header className="sticky top-0 z-30 flex h-[60px] items-center gap-2 border-b border-gray-100 bg-white/80 px-3 backdrop-blur-md sm:px-4 dark:border-zinc-800 dark:bg-[#0f1113]/80">
        <Link href="/" aria-label="Reblet home" className="flex shrink-0 items-center gap-2.5 pr-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
        </Link>
        <nav aria-label="Page path" className="flex min-w-0 flex-1 items-center gap-0.5 text-[15px] text-gray-500 dark:text-zinc-400">
          {trail.map((t, i) => (
            <span key={t.id} className="flex min-w-0 items-center gap-0.5">
              {i > 0 && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-300 dark:text-zinc-600" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              )}
              <Link
                href={i === 0 ? `/n/${shareId}` : `/n/${shareId}/${t.id}`}
                className={`flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors hover:bg-gray-100 dark:hover:bg-white/[0.08] ${i === trail.length - 1 ? "font-bold text-gray-900 dark:text-white" : ""}`}
              >
                {t.icon && <span aria-hidden="true">{t.icon}</span>}
                <span className="max-w-[200px] truncate">{t.title || "Untitled"}</span>
              </Link>
            </span>
          ))}
        </nav>
        <Link href="/notes" className="shrink-0 rounded-full bg-gray-900 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
          Try Reblet Notes
        </Link>
      </header>

      <main className={`mx-auto w-full pb-32 ${page.fullWidth ? "" : "max-w-[860px] border-gray-100 md:border-x dark:border-zinc-800"}`}>
        <div className={`${page.fullWidth ? "px-6 sm:px-16" : "px-5 sm:px-12"} ${font} ${page.smallText ? "note-small" : ""} pt-6`}>
          {page.cover && (
            <div className="aspect-[3/1] max-h-[260px] w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-white/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={page.cover} alt="" className="h-full w-full object-cover" />
            </div>
          )}
          {page.icon && (
            <div
              className={`flex h-[76px] w-[76px] items-center justify-center rounded-[22px] bg-gray-100 text-[42px] leading-none dark:bg-zinc-900 ${
                page.cover ? "relative -mt-10 ml-5 ring-4 ring-white dark:ring-[#0f1113]" : "mt-10"
              }`}
              aria-hidden="true"
            >
              {page.icon}
            </div>
          )}
          <h1 className={`note-title font-extrabold leading-[1.12] tracking-[-0.025em] text-gray-900 dark:text-white ${page.icon || page.cover ? "mt-5" : "mt-10"}`}>{page.title || "Untitled"}</h1>
          <p className="mt-3 flex items-center gap-2.5 text-[15px] text-gray-500 dark:text-zinc-400">
            {owner.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={owner.image} alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-200 text-xs font-bold text-gray-600 dark:bg-zinc-700 dark:text-zinc-200">
                {(owner.name || "?").charAt(0).toUpperCase()}
              </span>
            )}
            <span>
              <span className="font-bold text-gray-900 dark:text-white">{owner.name}</span> · Updated{" "}
              {new Date(page.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
          </p>
          <div className="notes-editor notes-readonly mt-6 border-t border-gray-100 pt-6 dark:border-zinc-800">
            <Content doc={doc} shareId={shareId} pages={pages} />
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-100 py-8 text-center text-sm text-gray-500 dark:border-zinc-800 dark:text-zinc-400">
        Made with{" "}
        <Link href="/notes" className="font-bold text-[#1d9bf0] hover:underline">
          Reblet Notes
        </Link>{" "}
        · Write, plan and share for free
      </footer>
    </div>
  );
}
