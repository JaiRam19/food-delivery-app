"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Activity, Bot, KeyRound, LayoutDashboard, Package, ShoppingCart, Users } from "lucide-react";
import { RequireAuth } from "@/components/require-auth";
import { cn } from "@/lib/format";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/agents", label: "AI Agents", icon: Bot },
  { href: "/admin/auth-lab", label: "Auth-service lab", icon: KeyRound },
  { href: "/admin/system", label: "System health", icon: Activity },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <RequireAuth admin needsProfile={false}>
      <div className="container-page grid gap-6 py-8 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <p className="label px-3">Admin</p>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.map((n) => {
              const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className={cn("relative flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold", active ? "text-royal-800" : "text-slate-500 hover:text-royal-600")}>
                  {active && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-white shadow-sm ring-1 ring-royal-100" />}
                  <n.icon className="relative h-4 w-4" />
                  <span className="relative">{n.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </RequireAuth>
  );
}
