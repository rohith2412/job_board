"use client";

import { useEffect, useState } from "react";
import { button, card, heading, input, quiet, SavedValue, type Fresh } from "@/components/admin/SavedValue";

async function ask(body?: object) {
  const res = await fetch("/api/admin/variables", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "That didn't work. Try again.");
  return d;
}

const EMPTY = { name: "", value: "" };

// Any other variable the site reads, saved here instead of in Vercel.
export default function VariablesCard() {
  const [names, setNames] = useState<string[] | null>(null);
  const [rows, setRows] = useState([EMPTY]);
  const [fresh, setFresh] = useState<Record<string, Fresh>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    ask().then((d) => alive && setNames(d.names), () => alive && setMessage({ text: "Couldn't load the variables. Refresh to try again.", bad: true }));
    return () => {
      alive = false;
    };
  }, []);

  async function send(bodies: { name?: string; value?: string; remove?: string }[], done: string, each?: () => void) {
    setBusy(true);
    setMessage(null);
    try {
      for (const body of bodies) {
        setNames((await ask(body)).names);
        const { name, value } = body;
        if (name && value) setFresh((all) => ({ ...all, [name.trim()]: { value: value.trim(), at: (all[name.trim()]?.at ?? 0) + 1 } }));
        each?.();
      }
      setMessage({ text: done, bad: false });
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : "That didn't work. Try again.", bad: true });
    } finally {
      setBusy(false);
    }
  }

  const change = (at: number, part: Partial<typeof EMPTY>) => setRows((all) => all.map((row, i) => (i === at ? { ...row, ...part } : row)));
  // Rows left empty don't count; one with only a name or only a value isn't ready to save.
  const filled = rows.filter((row) => row.name.trim() || row.value.trim());
  const ready = filled.length > 0 && filled.every((row) => row.name.trim() && row.value.trim());

  return (
    <section className={card}>
      <p className={heading}>Other variables</p>
      {names && names.length > 0 && (
        <ul className="mb-4 divide-y divide-gray-100 border-b border-gray-100 dark:divide-zinc-800 dark:border-zinc-800">
          {names.map((n) => (
            <li key={n} className="pb-3 pt-3 first:pt-0">
              <p className="break-all font-mono text-sm font-medium text-gray-900 dark:text-zinc-100">{n}</p>
              <SavedValue key={fresh[n]?.at ?? 0} fresh={fresh[n]?.value} load={async () => (await ask({ show: n })).value}>
                <button type="button" disabled={busy} onClick={() => send([{ remove: n }], `${n} removed.`)} className={quiet}>Remove</button>
              </SavedValue>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setRows(filled);
          // Each one leaves the form once it's saved, so after a mistake only the rest are left to fix.
          send(filled, filled.length === 1 ? `${filled[0].name} saved.` : `${filled.length} variables saved.`, () => setRows((all) => (all.length > 1 ? all.slice(1) : [EMPTY])));
        }}
      >
        <div className="mb-3 space-y-3">
          {rows.map((row, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`variable-name-${i}`} className="mb-1 block text-sm font-medium text-gray-900 dark:text-zinc-100">Name</label>
                <input id={`variable-name-${i}`} autoComplete="off" autoCapitalize="characters" spellCheck={false} disabled={busy} value={row.name} onChange={(e) => change(i, { name: e.target.value.toUpperCase().replace(/[\s-]/g, "_") })} placeholder="OPENAI_API_KEY" className={input} />
              </div>
              <div>
                <label htmlFor={`variable-value-${i}`} className="mb-1 block text-sm font-medium text-gray-900 dark:text-zinc-100">Value</label>
                <input id={`variable-value-${i}`} autoComplete="off" spellCheck={false} disabled={busy} value={row.value} onChange={(e) => change(i, { value: e.target.value })} className={input} />
                {rows.length > 1 && <button type="button" disabled={busy} onClick={() => setRows((all) => all.filter((_, at) => at !== i))} className={`mt-1 ${quiet}`}>Remove</button>}
              </div>
            </div>
          ))}
        </div>
        <button type="button" disabled={busy} onClick={() => setRows((all) => [...all, EMPTY])} className="mb-4 block w-full cursor-pointer rounded-lg border border-dashed border-gray-300 px-4 py-2 text-sm font-medium text-gray-900 hover:border-gray-900 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:border-white">
          + Add another variable
        </button>
        <button disabled={busy || !ready} className={button}>{busy ? "Saving" : filled.length > 1 ? `Save ${filled.length} variables` : "Save variable"}</button>
        {message && <p role={message.bad ? "alert" : "status"} className={`mt-3 text-sm ${message.bad ? "text-red-700 dark:text-red-300" : "text-green-800 dark:text-green-300"}`}>{message.text}</p>}
      </form>
      <p className="mt-3 text-xs text-gray-500 dark:text-zinc-400">Used instead of the one in Vercel with the same name, within about a minute. Google sign-in, image storage, Jooble and USAJobs keys start at the next deploy.</p>
    </section>
  );
}
