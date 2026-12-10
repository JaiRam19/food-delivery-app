import type { OrderStatus } from "./types";

/**
 * The backend only sets PENDING -> CONFIRMED / CANCELLED (SHIPPED/DELIVERED exist but are never set).
 * After CONFIRMED we SIMULATE the rest of the journey on the frontend, based on elapsed time,
 * so the animation survives page refreshes. If the backend ever sends SHIPPED/DELIVERED, those win.
 */
export type StageKey = "PLACED" | "CONFIRMED" | "PREPARING" | "PICKED_UP" | "ON_THE_WAY" | "DELIVERED";

export interface Stage {
  key: StageKey;
  label: string;
  hint: string;
  emoji: string;
  /** seconds this simulated stage lasts (only for stages after CONFIRMED) */
  seconds: number;
  simulated: boolean;
}

export const STAGES: Stage[] = [
  { key: "PLACED", label: "Order placed", hint: "Waiting for stock check (Kafka)", emoji: "🧾", seconds: 0, simulated: false },
  { key: "CONFIRMED", label: "Confirmed", hint: "Products reserved by product-service", emoji: "✅", seconds: 10, simulated: false },
  { key: "PREPARING", label: "Preparing", hint: "Packing your order", emoji: "👩‍🍳", seconds: 35, simulated: true },
  { key: "PICKED_UP", label: "Picked up", hint: "Rider has your order", emoji: "📦", seconds: 15, simulated: true },
  { key: "ON_THE_WAY", label: "On the way", hint: "Rider is heading to you", emoji: "🛵", seconds: 60, simulated: true },
  { key: "DELIVERED", label: "Delivered", hint: "Enjoy!", emoji: "🎉", seconds: 0, simulated: true },
];

export interface DeliveryState {
  cancelled: boolean;
  stageIndex: number;
  stage: Stage;
  /** 0..1 progress inside the current stage */
  stageProgress: number;
  /** 0..1 progress of the rider along the route (only moves during ON_THE_WAY) */
  routeProgress: number;
  /** seconds until delivered (null if unknown / done) */
  etaSeconds: number | null;
  simulated: boolean;
}

/** Spring sends LocalDateTime without a zone; the browser parses it as local time (same machine). */
export const parseDate = (s?: string) => (s ? new Date(s) : new Date());

export function deliveryState(status: OrderStatus, createdAt: string, updatedAt: string, now = Date.now()): DeliveryState {
  const base = { stageProgress: 0, routeProgress: 0, etaSeconds: null, simulated: false };
  if (status === "CANCELLED") return { ...base, cancelled: true, stageIndex: 0, stage: STAGES[0] };
  if (status === "DELIVERED") return { ...base, cancelled: false, stageIndex: 5, stage: STAGES[5], stageProgress: 1, routeProgress: 1 };
  if (status === "PENDING") return { ...base, cancelled: false, stageIndex: 0, stage: STAGES[0], stageProgress: 0.5 };

  // CONFIRMED (or SHIPPED): walk the simulated timeline from the confirmation moment
  const confirmedAt = Math.max(parseDate(createdAt).getTime(), parseDate(updatedAt).getTime());
  let elapsed = Math.max(0, (now - confirmedAt) / 1000);
  const startIndex = status === "SHIPPED" ? 4 : 1;
  const totalLeft = STAGES.slice(startIndex, 5).reduce((n, s) => n + s.seconds, 0);

  for (let i = startIndex; i < 5; i++) {
    const s = STAGES[i];
    if (elapsed < s.seconds) {
      const stageProgress = elapsed / s.seconds;
      const passed = STAGES.slice(startIndex, i).reduce((n, x) => n + x.seconds, 0) + elapsed;
      return {
        cancelled: false,
        stageIndex: i,
        stage: s,
        stageProgress,
        routeProgress: s.key === "ON_THE_WAY" ? stageProgress : 0,
        etaSeconds: Math.max(0, Math.round(totalLeft - passed)),
        simulated: s.simulated,
      };
    }
    elapsed -= s.seconds;
  }
  return { cancelled: false, stageIndex: 5, stage: STAGES[5], stageProgress: 1, routeProgress: 1, etaSeconds: 0, simulated: true };
}

export function formatEta(seconds: number | null) {
  if (seconds === null) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
