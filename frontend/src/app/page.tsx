"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Bot, Radio, ShieldCheck, Zap } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";

const FLOATING = ["🍕", "🍔", "🥤", "🍜", "🍩", "🥗"];

function HeroArt() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-md">
      <motion.div
        className="absolute inset-6 rounded-full bg-gradient-to-br from-royal-300 via-royal-400 to-royal-600 shadow-2xl shadow-royal-500/40"
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ duration: 4, repeat: Infinity }}
      />
      <motion.div
        className="absolute inset-0 rounded-full border-2 border-dashed border-peach-300"
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
      />
      {FLOATING.map((f, i) => {
        const angle = (i / FLOATING.length) * Math.PI * 2;
        return (
          <motion.span
            key={f}
            className="absolute flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl shadow-lg"
            style={{ left: `calc(50% + ${Math.cos(angle) * 46}% - 28px)`, top: `calc(50% + ${Math.sin(angle) * 46}% - 28px)` }}
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3, delay: i * 0.4, repeat: Infinity }}
          >
            {f}
          </motion.span>
        );
      })}
      <div className="absolute inset-x-16 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/30" />
      <motion.div
        className="absolute top-1/2 -translate-y-1/2 text-7xl drop-shadow-xl"
        animate={{ left: ["18%", "58%", "18%"], scaleX: [1, 1, -1, -1, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", times: [0, 0.45, 0.5, 0.95, 1] }}
      >
        🛵
      </motion.div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-peach-100 blur-3xl" />
        <div className="absolute top-40 -left-40 h-96 w-96 rounded-full bg-royal-100 blur-3xl" />
        <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="chip bg-peach-100 text-peach-600">
              <Zap className="h-3.5 w-3.5" /> Event-driven delivery with Kafka
            </span>
            <h1 className="mt-5 text-4xl leading-[1.1] font-extrabold tracking-tight text-royal-900 sm:text-6xl">
              Cravings, delivered at <span className="bg-gradient-to-r from-royal-500 to-peach-400 bg-clip-text text-transparent">wave speed</span>.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-slate-500">
              Order snacks, drinks, groceries and essentials, then track your rider live. An AI assistant built on Spring AI and LangChain4j agents is ready to help.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/menu" className="btn-primary px-6 py-3 text-base">
                Order now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/ai" className="btn-outline px-6 py-3 text-base">
                <Bot className="h-4 w-4" /> Ask the AI
              </Link>
            </div>
            <div className="mt-10 flex gap-8 text-sm">
              {[
                ["8", "microservices"],
                ["3", "order flows"],
                ["∞", "AI agents to build"],
              ].map(([n, l]) => (
                <div key={l}>
                  <p className="text-2xl font-extrabold text-royal-700">{n}</p>
                  <p className="text-slate-500">{l}</p>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }}>
            <HeroArt />
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-12">
        <h2 className="section-title">Shop by category</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c, i) => (
            <motion.div key={c.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
              <Link href={`/menu?category=${encodeURIComponent(c.name)}`} className={`card group flex flex-col items-center gap-2 bg-gradient-to-br ${c.tile} p-5 transition hover:-translate-y-1 hover:shadow-lg`}>
                <span className="text-4xl transition group-hover:scale-125 group-hover:-rotate-6">{c.emoji}</span>
                <span className="text-sm font-bold text-royal-900">{c.name}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-12">
        <h2 className="section-title">How your order travels</h2>
        <p className="mt-1 text-sm text-slate-500">Each step is a real microservice call. Open Zipkin to see the trace.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            { e: "🔐", t: "Sign in", d: "Keycloak issues a JWT; the gateway validates it on every request." },
            { e: "🧾", t: "Place order", d: "order-service saves it as PENDING and publishes an event to Kafka." },
            { e: "📦", t: "Stock check", d: "product-service consumes the event and replies on product-events." },
            { e: "🛵", t: "Track live", d: "Status flips to CONFIRMED; the rider animation takes over." },
          ].map((s, i) => (
            <motion.div key={s.t} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="card relative p-6">
              <span className="absolute top-4 right-4 font-mono text-xs text-royal-200">0{i + 1}</span>
              <span className="text-3xl">{s.e}</span>
              <h3 className="mt-3 font-bold text-royal-900">{s.t}</h3>
              <p className="mt-1 text-sm text-slate-500">{s.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* AI teaser */}
      <section className="container-page py-12">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-royal-500 to-royal-700 p-8 text-white sm:p-12">
          <motion.div className="absolute -right-10 -bottom-10 text-[180px] opacity-20" animate={{ rotate: [0, 8, 0] }} transition={{ duration: 6, repeat: Infinity }}>
            🤖
          </motion.div>
          <div className="relative max-w-xl">
            <span className="chip bg-white/15 text-peach-200">
              <Radio className="h-3.5 w-3.5" /> Streaming · Tool calls · RAG
            </span>
            <h2 className="mt-4 text-3xl font-extrabold">Meet your AI agents</h2>
            <p className="mt-2 text-royal-100">
              Chat with a food concierge, order tracker or support agent. Watch each tool call and reasoning step as it streams in, and upload documents for RAG.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/ai" className="btn bg-white text-royal-700 hover:bg-royal-50">
                Open AI Assistant <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/ai/knowledge" className="btn bg-peach-400 text-white hover:bg-peach-500">
                <ShieldCheck className="h-4 w-4" /> Knowledge base
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
