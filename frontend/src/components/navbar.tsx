"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { Bot, ChevronDown, LogOut, Menu as MenuIcon, Package, ShieldCheck, ShoppingBag, User, X } from "lucide-react";
import { useState } from "react";
import { cartCount, useCart } from "@/lib/cart-store";
import { useMounted, useRoles } from "@/lib/hooks";
import { cn } from "@/lib/format";

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2">
      <motion.span
        whileHover={{ rotate: -12, scale: 1.08 }}
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-royal-400 to-royal-600 text-lg shadow-md shadow-royal-500/30"
      >
        🛵
      </motion.span>
      <span className="text-lg font-extrabold tracking-tight text-royal-900">
        CodeWave<span className="text-peach-500">Eats</span>
      </span>
    </Link>
  );
}

async function logout() {
  await fetch("/api/logout", { method: "POST" }).catch(() => undefined); // ends the Keycloak session (back-channel)
  await signOut({ callbackUrl: "/" });
}

export function Navbar() {
  const { status, data } = useSession();
  const { isAdmin } = useRoles();
  const path = usePathname();
  const lines = useCart((s) => s.lines);
  const pulse = useCart((s) => s.pulse);
  const mounted = useMounted();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const count = mounted ? cartCount(lines) : 0;

  const links = [
    { href: "/menu", label: "Menu" },
    { href: "/orders", label: "My Orders" },
    { href: "/ai", label: "AI Assistant", icon: Bot },
    ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-royal-100/70 bg-white/80 backdrop-blur-xl">
      <nav className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const active = path === l.href || path.startsWith(l.href + "/");
            return (
              <Link key={l.href} href={l.href} className={cn("relative rounded-lg px-3.5 py-2 text-sm font-semibold transition", active ? "text-royal-700" : "text-slate-500 hover:text-royal-600")}>
                {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-royal-50" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                <span className="relative flex items-center gap-1.5">
                  {l.icon && <l.icon className="h-4 w-4" />}
                  {l.label}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Link href="/cart" className="relative rounded-xl p-2.5 text-royal-700 transition hover:bg-royal-50" aria-label="Cart">
            <ShoppingBag className="h-5 w-5" />
            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  key={pulse}
                  initial={{ scale: 0.4 }}
                  animate={{ scale: [1.5, 1] }}
                  exit={{ scale: 0 }}
                  className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-peach-400 px-1 text-[11px] font-bold text-white"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          {status === "authenticated" ? (
            <div className="relative hidden md:block">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-xl py-1.5 pr-2 pl-1.5 transition hover:bg-royal-50">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-peach-100 text-sm font-bold text-peach-600">
                  {(data.user?.name ?? "U").charAt(0).toUpperCase()}
                </span>
                <span className="max-w-28 truncate text-sm font-semibold text-royal-900">{data.user?.name}</span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
              <AnimatePresence>
                {menu && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    onMouseLeave={() => setMenu(false)}
                    className="card absolute right-0 mt-2 w-56 overflow-hidden p-1.5"
                  >
                    <div className="px-3 py-2 text-xs text-slate-400">{data.user?.email}</div>
                    <MenuLink href="/profile" icon={User} onClick={() => setMenu(false)}>Profile & addresses</MenuLink>
                    <MenuLink href="/orders" icon={Package} onClick={() => setMenu(false)}>My orders</MenuLink>
                    <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link href="/login" className="btn-ghost">Sign in</Link>
              <Link href="/login?mode=signup" className="btn-primary">Sign up</Link>
            </div>
          )}

          <button className="rounded-xl p-2.5 text-royal-700 hover:bg-royal-50 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden border-t border-royal-100 md:hidden">
            <div className="container-page flex flex-col gap-1 py-3">
              {[...links, { href: "/profile", label: "Profile" }, { href: "/cart", label: "Cart" }].map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 font-semibold text-royal-800 hover:bg-royal-50">
                  {l.label}
                </Link>
              ))}
              {status === "authenticated" ? (
                <button onClick={logout} className="btn-danger mt-2">Sign out</button>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={() => setOpen(false)} className="btn-outline">Sign in</Link>
                  <Link href="/login?mode=signup" onClick={() => setOpen(false)} className="btn-primary">Sign up</Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function MenuLink({ href, icon: Icon, children, onClick }: { href: string; icon: typeof User; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-royal-50">
      <Icon className="h-4 w-4 text-royal-500" /> {children}
    </Link>
  );
}
