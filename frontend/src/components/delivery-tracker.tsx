"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { deliveryState, formatEta, STAGES } from "@/lib/delivery";
import { cn } from "@/lib/format";
import { useNow } from "@/lib/hooks";
import type { OrderStatus } from "@/lib/types";

const ROUTE = "M 40 150 C 120 40, 200 200, 290 110 S 420 30, 520 90";

/** Map-like card with a rider moving along an SVG path. */
function RouteMap({ progress, stageKey }: { progress: number; stageKey: string }) {
  const pathRef = useRef<SVGPathElement>(null);
  const [pt, setPt] = useState({ x: 40, y: 150, angle: 0 });

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const len = path.getTotalLength();
    const p = path.getPointAtLength(len * progress);
    const q = path.getPointAtLength(Math.min(len, len * progress + 2));
    setPt({ x: p.x, y: p.y, angle: Math.atan2(q.y - p.y, q.x - p.x) * (180 / Math.PI) });
  }, [progress]);

  const riding = stageKey === "ON_THE_WAY";
  const delivered = stageKey === "DELIVERED";

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-royal-50 to-peach-50">
      {/* city grid */}
      <svg className="absolute inset-0 h-full w-full opacity-40" aria-hidden>
        <defs>
          <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#c9d6f8" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
      <svg viewBox="0 0 560 200" className="relative w-full">
        <path d={ROUTE} fill="none" stroke="#e4ebfc" strokeWidth="14" strokeLinecap="round" />
        <path ref={pathRef} d={ROUTE} fill="none" stroke="#c9d6f8" strokeWidth="3" strokeDasharray="8 10" strokeLinecap="round" />
        {/* travelled part */}
        <motion.path d={ROUTE} fill="none" stroke="#4a72e3" strokeWidth="5" strokeLinecap="round" initial={false} animate={{ pathLength: progress }} transition={{ duration: 0.9, ease: "linear" }} />
      </svg>

      {/* store */}
      <div className="absolute" style={{ left: `${(40 / 560) * 100}%`, top: `${(150 / 200) * 100}%`, transform: "translate(-50%,-50%)" }}>
        <motion.div animate={stageKey === "PREPARING" ? { scale: [1, 1.12, 1] } : {}} transition={{ duration: 1.2, repeat: Infinity }} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-lg">
          🏪
        </motion.div>
        {stageKey === "PREPARING" && (
          <div className="absolute -top-6 left-1/2 flex -translate-x-1/2 gap-1">
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="block h-3 w-1.5 rounded-full bg-slate-300" animate={{ y: [-2, -14], opacity: [0.8, 0] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.3 }} />
            ))}
          </div>
        )}
      </div>

      {/* home */}
      <div className="absolute" style={{ left: `${(520 / 560) * 100}%`, top: `${(90 / 200) * 100}%`, transform: "translate(-50%,-50%)" }}>
        <span className="absolute inset-0 animate-ping rounded-2xl bg-peach-300 opacity-40" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-lg">🏠</div>
      </div>

      {/* rider */}
      {(riding || delivered || stageKey === "PICKED_UP") && (
        <motion.div
          className="absolute text-4xl drop-shadow-lg"
          initial={false}
          animate={{ left: `${(pt.x / 560) * 100}%`, top: `${(pt.y / 200) * 100}%` }}
          transition={{ duration: 0.9, ease: "linear" }}
          style={{ transform: "translate(-50%,-70%)" }}
        >
          <motion.span className="block" animate={riding ? { y: [0, -3, 0] } : {}} transition={{ duration: 0.4, repeat: Infinity }} style={{ display: "inline-block", transform: Math.abs(pt.angle) > 90 ? "scaleX(1)" : "scaleX(-1)" }}>
            🛵
          </motion.span>
        </motion.div>
      )}
    </div>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 28 });
  const colors = ["#4a72e3", "#ffa766", "#a2b8f2", "#ffd8b8", "#34d399"];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((_, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block h-2.5 w-1.5 rounded-sm"
          style={{ left: `${(i / pieces.length) * 100}%`, background: colors[i % colors.length] }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{ y: 420, rotate: 540, opacity: 0 }}
          transition={{ duration: 2.2 + (i % 5) * 0.3, delay: (i % 7) * 0.08, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

export function DeliveryTracker({ status, createdAt, updatedAt }: { status: OrderStatus; createdAt: string; updatedAt: string }) {
  const now = useNow(1000);
  const d = deliveryState(status, createdAt, updatedAt, now);

  if (d.cancelled)
    return (
      <div className="card flex flex-col items-center gap-2 p-10 text-center">
        <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} className="text-6xl">
          🚫
        </motion.div>
        <h2 className="text-xl font-extrabold text-red-600">Order cancelled</h2>
        <p className="text-sm text-slate-500">It was cancelled by you, or product-service reported products NOT_AVAILABLE.</p>
      </div>
    );

  const delivered = d.stage.key === "DELIVERED";

  return (
    <div className="card relative overflow-hidden p-6">
      {delivered && <Confetti />}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <AnimatePresence mode="wait">
            <motion.h2 key={d.stage.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-2xl font-extrabold text-royal-900">
              {d.stage.emoji} {d.stage.label}
            </motion.h2>
          </AnimatePresence>
          <p className="text-sm text-slate-500">{d.stage.hint}</p>
        </div>
        {d.etaSeconds !== null && !delivered && (
          <div className="rounded-2xl bg-peach-50 px-4 py-2 text-right">
            <p className="text-xs font-semibold text-peach-600 uppercase">Arriving in</p>
            <p className="font-mono text-2xl font-extrabold text-peach-600">{formatEta(d.etaSeconds)}</p>
          </div>
        )}
        {status === "PENDING" && (
          <div className="flex items-center gap-2 rounded-2xl bg-royal-50 px-4 py-2 text-sm font-semibold text-royal-700">
            <motion.span animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}>
              ⏳
            </motion.span>
            Waiting for product-service via Kafka…
          </div>
        )}
      </div>

      <RouteMap progress={d.routeProgress} stageKey={d.stage.key} />

      {/* timeline */}
      <ol className="mt-6 grid grid-cols-6 gap-1">
        {STAGES.map((s, i) => {
          const done = i < d.stageIndex || delivered;
          const current = i === d.stageIndex && !delivered;
          return (
            <li key={s.key} className="flex flex-col items-center text-center">
              <div className="relative flex w-full items-center">
                <div className={cn("h-1 flex-1 rounded-full", i === 0 ? "opacity-0" : done || current ? "bg-royal-400" : "bg-royal-100")} />
                <motion.div
                  initial={false}
                  animate={{ scale: current ? [1, 1.15, 1] : 1 }}
                  transition={{ duration: 1.2, repeat: current ? Infinity : 0 }}
                  className={cn(
                    "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base",
                    done ? "bg-royal-500 text-white" : current ? "bg-peach-400 text-white shadow-lg shadow-peach-400/40" : "bg-royal-50 text-slate-400",
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : <span>{s.emoji}</span>}
                </motion.div>
                <div className={cn("h-1 flex-1 rounded-full", i === STAGES.length - 1 ? "opacity-0" : done ? "bg-royal-400" : "bg-royal-100")} />
              </div>
              <span className={cn("mt-2 text-[11px] leading-tight font-semibold", done || current ? "text-royal-800" : "text-slate-400")}>{s.label}</span>
              {s.simulated && <span className="text-[9px] text-slate-300">simulated</span>}
            </li>
          );
        })}
      </ol>
      {d.simulated && (
        <p className="mt-4 rounded-xl bg-royal-50 p-3 text-xs text-royal-700">
          ℹ️ The backend stops at CONFIRMED. Preparing → Delivered is simulated on the frontend until order-service starts sending SHIPPED/DELIVERED.
        </p>
      )}
    </div>
  );
}
