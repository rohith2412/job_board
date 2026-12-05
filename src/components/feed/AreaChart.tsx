"use client";

import { useId, useState } from "react";
import { dayLabel, fmt, type DayRow, type Metric } from "./analytics";

const W = 600;
const H = 220;
const PAD = { top: 12, right: 8, bottom: 26, left: 8 };

// A "nice" top for the y axis: 1, 2, 2.5 or 5 times a power of ten, at least the largest value.
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v)!;
}

// One metric over time: a 2px line over a soft fill, recessive gridlines, and a crosshair with the day's
// value on hover or touch. The numbers are also in a table for screen readers.
export default function AreaChart({ series, metric, label }: { series: DayRow[]; metric: Metric; label: string }) {
  const gid = useId();
  const [hover, setHover] = useState<number | null>(null);
  const values = series.map((d) => d[metric]);
  const top = niceMax(Math.max(...values, 0));
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (series.length > 1 ? (i / (series.length - 1)) * iw : iw / 2);
  const y = (v: number) => PAD.top + ih - (v / top) * ih;
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1).toFixed(1)},${PAD.top + ih} L${x(0).toFixed(1)},${PAD.top + ih} Z`;
  const ticks = [0, 0.5, 1].map((f) => Math.round(top * f));
  const xLabels = [0, Math.floor((series.length - 1) / 2), series.length - 1];

  function pick(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const fx = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((fx - PAD.left) / iw) * (series.length - 1));
    setHover(Math.max(0, Math.min(series.length - 1, i)));
  }

  const h = hover !== null ? series[hover] : null;

  return (
    <div className="relative">
      <div
        className="relative touch-pan-y"
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`${label} per day`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-56 w-full sm:h-64" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#1d9bf0" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1d9bf0" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <line key={t} x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} vectorEffect="non-scaling-stroke" className="stroke-gray-200 dark:stroke-zinc-800" strokeDasharray={t ? "3 4" : undefined} />
          ))}
          <path d={area} fill={`url(#${gid})`} />
          <path d={line} fill="none" stroke="#1d9bf0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {h && hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} vectorEffect="non-scaling-stroke" className="stroke-gray-400 dark:stroke-zinc-500" strokeDasharray="2 3" />
          )}
        </svg>
        {/* Marker and labels are HTML so they don't stretch with the chart. */}
        {h && hover !== null && (
          <>
            <span
              className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#1d9bf0] shadow dark:border-zinc-900"
              style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(values[hover]) / H) * 100}%` }}
            />
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs text-white shadow-lg dark:bg-white dark:text-gray-900"
              style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}
            >
              <span className="block font-semibold tabular-nums">{fmt(values[hover])} {label.toLowerCase()}</span>
              <span className="block opacity-70">{dayLabel(h.day, { weekday: "short", month: "short", day: "numeric" })}</span>
            </div>
          </>
        )}
        {ticks.slice(1).map((t) => (
          <span key={t} className="pointer-events-none absolute right-2 -translate-y-full pb-0.5 text-[11px] tabular-nums text-gray-400 dark:text-zinc-500" style={{ top: `${(y(t) / H) * 100}%` }}>
            {fmt(t)}
          </span>
        ))}
      </div>
      <div className="mt-1 flex justify-between px-2 text-[11px] text-gray-400 dark:text-zinc-500">
        {xLabels.map((i) => (
          <span key={i}>{series[i] ? dayLabel(series[i].day) : ""}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{label} per day</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>{label}</th>
          </tr>
        </thead>
        <tbody>
          {series.map((d) => (
            <tr key={d.day}>
              <td>{d.day}</td>
              <td>{d[metric]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// A tiny trend line for a metric card.
export function Sparkline({ values }: { values: number[] }) {
  const top = Math.max(...values, 1);
  const pts = values.map((v, i) => `${((i / Math.max(values.length - 1, 1)) * 100).toFixed(1)},${(28 - (v / top) * 24).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="#1d9bf0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={values.some(Boolean) ? 1 : 0.35} />
    </svg>
  );
}
