"use client";

import { useMutation } from "@tanstack/react-query";
import { Copy, KeyRound, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import { Field, PageHeader, ServiceTag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { authLabApi } from "@/lib/services";
import { cn } from "@/lib/format";

/** Playground for auth-service: its own users/JWTs, separate from Keycloak (called directly, not via gateway). */
export default function AuthLab() {
  const [token, setToken] = useState("");
  const [log, setLog] = useState<{ ok: boolean; call: string; result: string }[]>([]);
  const [reg, setReg] = useState({ username: "", password: "", email: "" });
  const [login, setLogin] = useState({ username: "", password: "" });
  const [roles, setRoles] = useState({ username: "", roles: "ROLE_USER", privileges: "READ_PRIVILEGE" });


  const run = useMutation({
    mutationFn: async ({ call, fn }: { call: string; fn: () => Promise<unknown> }) => ({ call, result: await fn() }),
    onSuccess: ({ call, result }) => setLog((l) => [{ ok: true, call, result: typeof result === "string" ? result : JSON.stringify(result, null, 2) }, ...l]),
    onError: (e, { call }) => setLog((l) => [{ ok: false, call, result: friendlyError(e) }, ...l]),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Auth-service lab" subtitle="auth-service issues its own JWTs (HMAC secret). The gateway only trusts Keycloak, so this page calls auth-service on :8086 directly." action={<ServiceTag name="auth-service :8086" />} />

      <div className="grid gap-6 lg:grid-cols-2">
        <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); run.mutate({ call: "POST /api/auth/register", fn: () => authLabApi.register(reg.username, reg.password, reg.email) }); }}>
          <h2 className="flex items-center gap-2 font-bold text-royal-900"><UserPlus className="h-4 w-4 text-royal-500" /> Register</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input required className="input" placeholder="username" value={reg.username} onChange={(e) => setReg({ ...reg, username: e.target.value })} />
            <input required type="password" className="input" placeholder="password" value={reg.password} onChange={(e) => setReg({ ...reg, password: e.target.value })} />
            <input required type="email" className="input" placeholder="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} />
          </div>
          <button className="btn-outline">Register</button>
        </form>

        <form className="card space-y-3 p-5" onSubmit={(e) => {
          e.preventDefault();
          run.mutate({ call: "POST /api/auth/login", fn: async () => { const t = await authLabApi.login(login.username, login.password); setToken(String(t)); return t; } });
        }}>
          <h2 className="flex items-center gap-2 font-bold text-royal-900"><LogIn className="h-4 w-4 text-royal-500" /> Login → JWT</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required className="input" placeholder="username" value={login.username} onChange={(e) => setLogin({ ...login, username: e.target.value })} />
            <input required type="password" className="input" placeholder="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} />
          </div>
          <button className="btn-primary">Login</button>
        </form>
      </div>

      <section className="card space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-bold text-royal-900"><KeyRound className="h-4 w-4 text-peach-500" /> Current auth-service token</h2>
        <div className="flex gap-2">
          <textarea rows={2} className="input font-mono text-[11px]" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Login to get a token, or paste one" />
          <button className="btn-ghost" onClick={() => { navigator.clipboard.writeText(token); toast.info("Copied"); }}><Copy className="h-4 w-4" /></button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-outline" disabled={!token} onClick={() => run.mutate({ call: "GET /api/auth/validate", fn: () => authLabApi.validate(token) })}>Validate</button>
          {(["welcome", "user/welcome", "manager/welcome", "admin/welcome"] as const).map((w) => (
            <button key={w} className="btn-outline" onClick={() => run.mutate({ call: `GET /api/auth/${w}`, fn: () => authLabApi.welcome(w, token || undefined) })}>/{w}</button>
          ))}
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-bold text-royal-900"><ShieldCheck className="h-4 w-4 text-royal-500" /> Manage roles & privileges (needs ROLE_ADMIN in the auth-service token)</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Username"><input className="input" value={roles.username} onChange={(e) => setRoles({ ...roles, username: e.target.value })} /></Field>
          <Field label="Roles (comma separated)"><input className="input" value={roles.roles} onChange={(e) => setRoles({ ...roles, roles: e.target.value })} /></Field>
          <Field label="Privileges (comma separated)"><input className="input" value={roles.privileges} onChange={(e) => setRoles({ ...roles, privileges: e.target.value })} /></Field>
        </div>
        <div className="flex gap-2">
          <button className="btn-outline" disabled={!token} onClick={() => run.mutate({ call: "POST /admin/manage/roles", fn: () => authLabApi.manageRoles(token, { username: roles.username, roles: roles.roles.split(",").map((s) => s.trim()) }) })}>Set roles</button>
          <button className="btn-outline" disabled={!token} onClick={() => run.mutate({ call: "POST /admin/manage/privileges", fn: () => authLabApi.managePrivileges(token, { username: roles.username, privileges: roles.privileges.split(",").map((s) => s.trim()) }) })}>Set privileges</button>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold text-royal-900">Responses</h2>
        {log.length === 0 && <p className="text-sm text-slate-400">Call an endpoint to see the response.</p>}
        <div className="space-y-2">
          {log.map((l, i) => (
            <div key={i} className={cn("rounded-xl p-3 text-xs", l.ok ? "bg-emerald-50" : "bg-red-50")}>
              <p className={cn("font-mono font-bold", l.ok ? "text-emerald-700" : "text-red-600")}>{l.ok ? "✓" : "✗"} {l.call}</p>
              <pre className="mt-1 overflow-x-auto font-mono break-all whitespace-pre-wrap text-slate-700">{l.result}</pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
