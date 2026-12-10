"use client";

import { motion } from "motion/react";
import { useState } from "react";

/** KPI tile: a headline number, no plot. */
export function StatTile({ label, value, sub, emoji, delay = 0 }: { label: string; value: string; sub?: string; emoji: string; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
        <span className="text-xl">{emoji}</span>
      </div>
      <p className="mt-2 text-3xl font-extrabold text-royal-900 tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </motion.div>
  );
}

export interface BarDatum {
  label: string;
  value: number;
  /** optional leading marker (icon/emoji) so identity never relies on color */
  marker?: string;
  hint?: string;
}

/**
 * Single-series horizontal bar chart (one hue => no legend).
 * Bars are anchored at the baseline with a rounded data-end; values are direct-labelled in text ink.
 */
export function HBarChart({ data, format = (v) => String(v), empty = "No data" }: { data: BarDatum[]; format?: (v: number) => string; empty?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  if (!data.length) return <p className="py-8 text-center text-sm text-slate-400">{empty}</p>;
  return (
    <ul className="space-y-2.5" role="list">
      {data.map((d, i) => (
        <li
          key={d.label + i}
          className="group relative grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(null)}
        >
          <span className="truncate text-slate-600" title={d.label}>
            {d.marker && <span className="mr-1">{d.marker}</span>}
            {d.label}
          </span>
          {/* hit target is the whole row, taller than the 10px mark */}
          <div className="relative h-6">
            <div className="absolute inset-y-[7px] left-0 right-0 rounded-r bg-royal-50" />
            <motion.div
              className="absolute inset-y-[7px] left-0 rounded-r-[4px] bg-royal-500"
              style={{ opacity: hover === null || hover === i ? 1 : 0.45 }}
              initial={{ width: 0 }}
              animate={{ width: `${max ? (d.value / max) * 100 : 0}%` }}
              transition={{ duration: 0.7, delay: i * 0.05, ease: "easeOut" }}
            />
            {hover === i && (
              <div className="pointer-events-none absolute -top-9 left-0 z-10 rounded-lg bg-royal-900 px-2.5 py-1 text-xs whitespace-nowrap text-white shadow-lg">
                {d.label}: <b>{format(d.value)}</b>
                {d.hint && <span className="text-royal-200"> · {d.hint}</span>}
              </div>
            )}
          </div>
          <span className="w-20 text-right font-semibold text-royal-900 tabular-nums">{format(d.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Table view of the same data (accessibility / exact values). */
export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-royal-100 text-xs text-slate-500 uppercase">
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-royal-50 last:border-0 hover:bg-royal-50/50">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2 text-slate-700 tabular-nums">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
