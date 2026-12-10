"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Maximize2, MessageCircle, X } from "lucide-react";
import { useState } from "react";
import { aiApi } from "@/lib/ai/client";
import { useAgentChat } from "@/lib/ai/use-agent-chat";
import { cartCount, useCart } from "@/lib/cart-store";
import { useMe } from "@/lib/hooks";
import { ChatMessages, Composer } from "./chat-view";

const SUGGESTIONS = ["Recommend some snacks", "Where is my order?", "Suggest a healthy drink"];

/** Floating assistant on every page (except /ai), passing page + cart context to the agent. */
export function AssistantWidget() {
  const { status } = useSession();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const me = useMe();
  const lines = useCart((s) => s.lines);
  const agents = useQuery({ queryKey: ["ai-agents"], queryFn: aiApi.agents, enabled: status === "authenticated" && open });
  const agent = agents.data?.find((a) => a.enabled) ;
  const chat = useAgentChat({
    agentId: agent?.id ?? "food-concierge",
    context: () => ({ userId: me.data?.userId, page: path, cartItems: cartCount(lines) }),
  });

  if (status !== "authenticated" || path.startsWith("/ai")) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="card fixed right-4 bottom-24 z-[80] flex h-[560px] max-h-[75vh] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden"
          >
            <div className="flex items-center gap-3 bg-gradient-to-r from-royal-500 to-royal-600 px-4 py-3 text-white">
              <span className="text-2xl">{agent?.icon ?? "🤖"}</span>
              <div className="flex-1">
                <p className="text-sm font-bold">{agent?.name ?? "AI Assistant"}</p>
                <p className="text-[11px] text-royal-100">{agent ? `${agent.framework} · ${agent.model}` : "connecting…"}</p>
              </div>
              <Link href="/ai" className="rounded-lg p-1.5 hover:bg-white/15" title="Open full assistant">
                <Maximize2 className="h-4 w-4" />
              </Link>
              <button className="rounded-lg p-1.5 hover:bg-white/15" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-royal-50/40 p-4">
              <ChatMessages
                messages={chat.messages}
                agentIcon={agent?.icon}
                empty={
                  <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                    <motion.span animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity }} className="text-5xl">
                      {agent?.icon ?? "🤖"}
                    </motion.span>
                    <p className="text-sm text-slate-500">How can I help?</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {SUGGESTIONS.map((s) => (
                        <button key={s} className="chip bg-white text-royal-700 ring-1 ring-royal-100 hover:ring-royal-300" onClick={() => chat.send(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                }
              />
            </div>
            <div className="border-t border-royal-100 p-3">
              <Composer compact busy={chat.busy} onSend={chat.send} onStop={chat.stop} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen((o) => !o)}
        className="fixed right-5 bottom-5 z-[80] flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-peach-300 to-peach-500 text-white shadow-xl shadow-peach-400/40"
        aria-label="AI assistant"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(open)} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
            {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
          </motion.span>
        </AnimatePresence>
        {!open && <span className="absolute -top-1 -right-1 h-3.5 w-3.5 animate-ping rounded-full bg-royal-400" />}
      </motion.button>
    </>
  );
}
