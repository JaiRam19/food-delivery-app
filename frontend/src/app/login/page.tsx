"use client";

import { signIn } from "next-auth/react";
import { motion } from "motion/react";
import { KeyRound } from "lucide-react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

function LoginInner() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/menu";
  const error = params.get("error");
  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-md p-8 text-center">
        <motion.div animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 2, repeat: Infinity }} className="text-6xl">
          🛵
        </motion.div>
        <h1 className="mt-4 text-2xl font-extrabold text-royal-900">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500">Sign in with your Keycloak account (realm jairam1).</p>
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">Sign-in failed: {error}</p>}
        <button className="btn-primary mt-6 w-full py-3" onClick={() => signIn("keycloak", { callbackUrl })}>
          <KeyRound className="h-4 w-4" /> Continue with Keycloak
        </button>
        <div className="mt-6 rounded-xl bg-royal-50 p-4 text-left text-xs text-slate-600">
          <p className="mb-1 font-bold text-royal-800">Test accounts</p>
          <p>
            <code>jayram / jayram123</code> · admin
          </p>
          <p>
            <code>admin1 / admin123</code> · admin
          </p>
          <p>
            <code>user1 / user123</code> · customer
          </p>
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
