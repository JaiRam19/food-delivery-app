"use client";

import { signIn } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bot, Eye, EyeOff, Lock, Mail, MapPin, Phone, ShieldCheck, Sparkles, User } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Spinner } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { userApi } from "@/lib/services";
import { cn } from "@/lib/format";

type Mode = "signin" | "signup";

/* ---------------------------------------------------------------- left: brand panel */

const FOODS = [
  { e: "🍕", x: "12%", y: "18%", d: 0 },
  { e: "🍔", x: "72%", y: "12%", d: 0.6 },
  { e: "🍜", x: "82%", y: "48%", d: 1.2 },
  { e: "🥗", x: "8%", y: "56%", d: 0.3 },
  { e: "🍩", x: "48%", y: "30%", d: 0.9 },
  { e: "🌮", x: "34%", y: "62%", d: 1.5 },
];

const PERKS = [
  { icon: MapPin, title: "Live order tracking", text: "Watch your rider all the way to your door" },
  { icon: Bot, title: "AI food concierge", text: "Ask for “something spicy under ₹200”" },
  { icon: ShieldCheck, title: "Secure by design", text: "Your login is protected by Keycloak" },
];

function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-gradient-to-br from-royal-500 via-royal-600 to-royal-800 p-10 text-white lg:flex lg:flex-col">
      {/* soft glows */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-peach-400/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-royal-300/30 blur-3xl" />

      <Link href="/" className="relative z-10 flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 text-2xl backdrop-blur">🛵</span>
        <span className="text-xl font-extrabold tracking-tight">
          CodeWave<span className="text-peach-300">Eats</span>
        </span>
      </Link>

      {/* floating food */}
      <div className="relative z-0 mt-6 flex-1">
        {FOODS.map((f) => (
          <motion.span
            key={f.e}
            className="absolute text-5xl drop-shadow-lg select-none"
            style={{ left: f.x, top: f.y }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1, y: [0, -14, 0], rotate: [0, 6, -6, 0] }}
            transition={{
              opacity: { delay: f.d * 0.4, duration: 0.5 },
              scale: { delay: f.d * 0.4, type: "spring" },
              y: { delay: f.d, duration: 4, repeat: Infinity, ease: "easeInOut" },
              rotate: { delay: f.d, duration: 6, repeat: Infinity, ease: "easeInOut" },
            }}
          >
            {f.e}
          </motion.span>
        ))}
      </div>

      <div className="relative z-10">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="max-w-md text-4xl leading-tight font-extrabold"
        >
          Hot food, delivered to your door <span className="text-peach-300">fast.</span>
        </motion.h2>
        <ul className="mt-8 space-y-4">
          {PERKS.map((p, i) => (
            <motion.li
              key={p.title}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35 + i * 0.12 }}
              className="flex items-start gap-3"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <p.icon className="h-5 w-5 text-peach-200" />
              </span>
              <span>
                <span className="block font-bold">{p.title}</span>
                <span className="text-sm text-royal-100">{p.text}</span>
              </span>
            </motion.li>
          ))}
        </ul>

        {/* scooter driving along the road */}
        <div className="relative mt-10 h-12 overflow-hidden">
          <div className="absolute inset-x-0 bottom-2 border-t-2 border-dashed border-white/30" />
          <motion.span
            className="absolute bottom-2 text-4xl"
            animate={{ x: ["-15%", "620%"] }}
            transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
            style={{ scaleX: -1 }}
          >
            🛵
          </motion.span>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- inputs */

function IconInput({
  icon: Icon,
  right,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ElementType; right?: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-royal-400" />
      <input {...props} className={cn("input h-12 pl-10", right ? "pr-11" : "", className)} />
      {right && <div className="absolute top-1/2 right-2 -translate-y-1/2">{right}</div>}
    </div>
  );
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <IconInput
      icon={Lock}
      type={show ? "text" : "password"}
      {...props}
      right={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  );
}

/** 0-4: length, letters+numbers, mixed case, symbol */
function passwordScore(p: string) {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Za-z]/.test(p) && /[0-9]/.test(p)) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++;
  return s;
}
const STRENGTH = [
  { label: "", color: "bg-slate-200" },
  { label: "Weak", color: "bg-red-400" },
  { label: "Fair", color: "bg-peach-400" },
  { label: "Good", color: "bg-royal-400" },
  { label: "Strong", color: "bg-emerald-500" },
];

function StrengthMeter({ password }: { password: string }) {
  const score = passwordScore(password);
  if (!password) return null;
  return (
    <div className="mt-2 flex items-center gap-3">
      <div className="flex flex-1 gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= score ? STRENGTH[score].color : "bg-slate-200")}
            initial={false}
            animate={{ scaleY: i <= score ? 1 : 0.7 }}
          />
        ))}
      </div>
      <span className="w-12 text-right text-xs font-semibold text-slate-500">{STRENGTH[score].label}</span>
    </div>
  );
}

function ErrorBox({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.p
          key={message}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto", x: [0, -8, 8, -4, 4, 0] }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ x: { duration: 0.4 } }}
          className="overflow-hidden rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
          role="alert"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------------------------------------- sign in */

const DEMO = [
  { label: "Customer", user: "user1", pass: "user123" },
  { label: "Admin", user: "jayram", pass: "jayram123" },
];

function SignInForm({ callbackUrl, onSwitch }: { callbackUrl: string; onSwitch: () => void }) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await signIn("credentials", { identifier, password, redirect: false });
    if (res?.ok && !res.error) {
      toast.success("Welcome back! 👋");
      router.replace(callbackUrl);
      router.refresh();
      return;
    }
    setBusy(false);
    setError(res?.error && res.error !== "CredentialsSignin" ? res.error : "Incorrect email/username or password.");
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="identifier">Email or username</label>
        <IconInput id="identifier" icon={Mail} autoComplete="username" autoFocus required placeholder="you@example.com" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <PasswordInput id="password" autoComplete="current-password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>

      <ErrorBox message={error} />

      <motion.button whileTap={{ scale: 0.98 }} type="submit" disabled={busy} className="btn-primary h-12 w-full text-base">
        {busy ? <Spinner className="h-5 w-5 text-white" /> : <>Sign in <ArrowRight className="h-4 w-4" /></>}
      </motion.button>

      <p className="text-center text-sm text-slate-500">
        New to CodeWave Eats?{" "}
        <button type="button" onClick={onSwitch} className="font-bold text-royal-600 hover:text-royal-700">
          Create an account
        </button>
      </p>

      {/* quick fill for local testing */}
      <div className="rounded-2xl border border-dashed border-royal-200 bg-royal-50/60 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-royal-700">
          <Sparkles className="h-3.5 w-3.5" /> Try a demo account
        </p>
        <div className="flex flex-wrap gap-2">
          {DEMO.map((d) => (
            <button
              key={d.user}
              type="button"
              onClick={() => {
                setIdentifier(d.user);
                setPassword(d.pass);
                setError(null);
              }}
              className="rounded-full border border-royal-200 bg-white px-3 py-1 text-xs font-semibold text-royal-700 transition hover:border-royal-400 hover:bg-royal-100"
            >
              {d.label} · {d.user}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------- sign up */

type Step = "idle" | "account" | "signin" | "profile";
const STEP_TEXT: Record<Step, string> = {
  idle: "",
  account: "Creating your account…",
  signin: "Signing you in…",
  profile: "Setting up your profile…",
};

function SignUpForm({ callbackUrl, onSwitch }: { callbackUrl: string; onSwitch: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", phoneNumber: "", password: "", confirm: "" });
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const mismatch = f.confirm.length > 0 && f.confirm !== f.password;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (passwordScore(f.password) < 2 || f.password.length < 8) return setError("Use at least 8 characters with letters and numbers.");
    if (f.password !== f.confirm) return setError("Passwords don't match.");

    // 1) create the Keycloak user (server-side, via the admin API)
    setStep("account");
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName: f.firstName, lastName: f.lastName, email: f.email, phoneNumber: f.phoneNumber, password: f.password }),
    });
    if (!res.ok) {
      setStep("idle");
      return setError((await res.json().catch(() => ({}))).message ?? "Couldn't create the account.");
    }

    // 2) sign in with the new credentials
    setStep("signin");
    const login = await signIn("credentials", { identifier: f.email, password: f.password, redirect: false });
    if (!login?.ok || login.error) {
      setStep("idle");
      toast.success("Account created - please sign in.");
      return onSwitch();
    }

    // 3) create the user-service profile, so the user can order straight away
    setStep("profile");
    try {
      await userApi.register({
        userDetails: { firstName: f.firstName, lastName: f.lastName, email: f.email.toLowerCase(), phoneNumber: f.phoneNumber },
        preferences: { notifications: true, theme: "light", appLanguage: "english" },
      });
      toast.success(`Welcome to CodeWave Eats, ${f.firstName}! 🎉`);
      router.replace(callbackUrl);
    } catch (err) {
      // the account exists and is signed in; the onboarding page lets them retry the profile
      toast.error(`Account created, but the profile couldn't be saved: ${friendlyError(err)}`);
      router.replace(`/onboarding?next=${encodeURIComponent(callbackUrl)}`);
    }
    router.refresh();
  }

  const busy = step !== "idle";
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="firstName">First name</label>
          <IconInput id="firstName" icon={User} autoComplete="given-name" required autoFocus placeholder="Jaya" value={f.firstName} onChange={set("firstName")} />
        </div>
        <div>
          <label className="label" htmlFor="lastName">Last name</label>
          <IconInput id="lastName" icon={User} autoComplete="family-name" required placeholder="Ram" value={f.lastName} onChange={set("lastName")} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <IconInput id="email" icon={Mail} type="email" autoComplete="email" required placeholder="you@example.com" value={f.email} onChange={set("email")} />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone number</label>
        <IconInput id="phone" icon={Phone} type="tel" autoComplete="tel" required pattern="[0-9+ ]{8,15}" title="8-15 digits" placeholder="9876543210" value={f.phoneNumber} onChange={set("phoneNumber")} />
      </div>
      <div>
        <label className="label" htmlFor="newPassword">Password</label>
        <PasswordInput id="newPassword" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" value={f.password} onChange={set("password")} />
        <StrengthMeter password={f.password} />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirm password</label>
        <PasswordInput
          id="confirm"
          autoComplete="new-password"
          required
          placeholder="Repeat your password"
          value={f.confirm}
          onChange={set("confirm")}
          className={mismatch ? "border-red-300 focus:border-red-400 focus:ring-red-100" : undefined}
        />
        {mismatch && <p className="mt-1 text-xs text-red-500">Passwords don&apos;t match</p>}
      </div>

      <ErrorBox message={error} />

      <motion.button whileTap={{ scale: 0.98 }} type="submit" disabled={busy} className="btn-accent h-12 w-full text-base">
        {busy ? (
          <span className="flex items-center gap-2">
            <Spinner className="h-5 w-5 text-white" /> {STEP_TEXT[step]}
          </span>
        ) : (
          <>Create account <ArrowRight className="h-4 w-4" /></>
        )}
      </motion.button>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{" "}
        <button type="button" onClick={onSwitch} className="font-bold text-royal-600 hover:text-royal-700">
          Sign in
        </button>
      </p>
    </form>
  );
}

/* ---------------------------------------------------------------- page */

function AuthPage() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/menu";
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "signin");
  const urlError = params.get("error");

  return (
    // covers the app navbar/footer: the auth screen is full-page
    <div className="fixed inset-0 z-[90] grid grid-cols-1 overflow-x-hidden overflow-y-auto bg-white lg:grid-cols-[1.05fr_1fr]">
      <BrandPanel />

      <div className="relative flex min-h-full min-w-0 flex-col items-center justify-center bg-gradient-to-b from-white via-white to-peach-50/60 px-5 py-10 sm:px-10">
        {/* mobile brand */}
        <Link href="/" className="mb-8 flex items-center gap-2 lg:hidden">
          <span className="text-3xl">🛵</span>
          <span className="text-xl font-extrabold tracking-tight text-royal-900">
            CodeWave<span className="text-peach-500">Eats</span>
          </span>
        </Link>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <AnimatePresence mode="wait">
            <motion.div key={mode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              <h1 className="text-3xl font-extrabold tracking-tight text-royal-900">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
              <p className="mt-1.5 text-slate-500">
                {mode === "signin" ? "Sign in to order, track deliveries and chat with our AI." : "Join in seconds - your first order is just a few taps away."}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* segmented switch */}
          <div className="relative mt-7 grid grid-cols-2 rounded-2xl bg-royal-50 p-1">
            {(["signin", "signup"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn("relative z-10 rounded-xl py-2.5 text-sm font-bold transition-colors", mode === m ? "text-royal-700" : "text-slate-500 hover:text-royal-600")}
              >
                {mode === m && (
                  <motion.span layoutId="auth-tab" className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm shadow-royal-200" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                )}
                {m === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          {urlError && urlError !== "CredentialsSignin" && mode === "signin" && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">Please sign in again ({urlError}).</p>
          )}

          <div className="mt-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: mode === "signup" ? 24 : -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: mode === "signup" ? -24 : 24 }}
                transition={{ duration: 0.22 }}
              >
                {mode === "signin" ? (
                  <SignInForm callbackUrl={callbackUrl} onSwitch={() => setMode("signup")} />
                ) : (
                  <SignUpForm callbackUrl={callbackUrl} onSwitch={() => setMode("signin")} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Accounts are secured by Keycloak · OAuth 2.0 / OpenID Connect
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <AuthPage />
    </Suspense>
  );
}
