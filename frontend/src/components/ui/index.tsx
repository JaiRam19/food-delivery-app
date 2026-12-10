"use client";

import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { cn } from "@/lib/format";
import { friendlyError } from "@/lib/api";
import type { OrderStatus } from "@/lib/types";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-royal-500", className)} />;
}

export function PageLoader({ text = "Loading…" }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-slate-500">
      <motion.div animate={{ x: [-30, 30, -30] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} className="text-4xl">
        🛵
      </motion.div>
      <span className="text-sm">{text}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <AlertTriangle className="h-8 w-8 text-peach-500" />
      <p className="max-w-md text-sm text-slate-600">{friendlyError(error)}</p>
      {onRetry && (
        <button className="btn-outline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="animate-float text-5xl">
        {emoji}
      </motion.div>
      <h3 className="mt-2 text-lg font-bold text-royal-900">{title}</h3>
      {text && <p className="max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-peach-100 text-peach-600",
  CONFIRMED: "bg-royal-100 text-royal-700",
  PREPARING: "bg-peach-100 text-peach-600",
  PICKED_UP: "bg-royal-100 text-royal-700",
  ON_THE_WAY: "bg-royal-500 text-white",
  SHIPPED: "bg-royal-500 text-white",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-600",
};

export function StatusBadge({ status, label }: { status: OrderStatus | string; label?: string }) {
  return (
    <span className={cn("chip", STATUS_STYLE[status] ?? "bg-slate-100 text-slate-600")}>
      {(status === "PENDING" || status === "ON_THE_WAY") && (
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
        </span>
      )}
      {label ?? status.replaceAll("_", " ")}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-royal-900/30 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onClose}
        >
          <motion.div
            className={cn("card max-h-[90vh] w-full overflow-y-auto p-6", wide ? "max-w-3xl" : "max-w-lg")}
            initial={{ y: 30, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-royal-900">{title}</h3>
              <button className="rounded-lg p-1 text-slate-400 hover:bg-royal-50 hover:text-royal-700" onClick={onClose}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="section-title">
          {title}
        </motion.h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Small "which microservice handled this" tag; useful while learning the architecture. */
export function ServiceTag({ name }: { name: string }) {
  return <span className="chip bg-royal-50 font-mono text-[10px] text-royal-600 ring-1 ring-royal-100">⚙ {name}</span>;
}
