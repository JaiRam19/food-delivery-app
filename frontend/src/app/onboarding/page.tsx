"use client";

import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Suspense, useEffect, useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { Field, ServiceTag, Spinner } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { useMe } from "@/lib/hooks";
import { userApi } from "@/lib/services";

function Onboarding() {
  const { data } = useSession();
  const me = useMe();
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/menu";
  const qc = useQueryClient();
  const [first, ...rest] = (data?.user?.name ?? "").split(" ");
  const [form, setForm] = useState({ firstName: first ?? "", lastName: rest.join(" "), phoneNumber: "" });
  const [prefs, setPrefs] = useState({ notifications: true, theme: "light", appLanguage: "english" });

  useEffect(() => {
    if (me.data) router.replace(next);
  }, [me.data, router, next]);

  const register = useMutation({
    mutationFn: () =>
      userApi.register({ userDetails: { ...form, email: data?.user?.email ?? "" }, preferences: prefs }),
    onSuccess: async () => {
      toast.success("Profile created. Welcome aboard! 🎉");
      await qc.invalidateQueries({ queryKey: ["me"] });
      router.replace(next);
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  return (
    <div className="container-page flex justify-center py-12">
      <motion.form
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card w-full max-w-xl p-8"
        onSubmit={(e) => {
          e.preventDefault();
          register.mutate();
        }}
      >
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-royal-900">Complete your profile</h1>
            <p className="mt-1 text-sm text-slate-500">
              Your Keycloak account isn&apos;t linked to a user-service profile yet. We link them by email.
            </p>
          </div>
          <span className="text-4xl">👋</span>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="First name">
            <input required className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </Field>
          <Field label="Last name">
            <input required className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </Field>
          <Field label="Email (from Keycloak)">
            <input className="input bg-royal-50" value={data?.user?.email ?? ""} disabled />
          </Field>
          <Field label="Phone number">
            <input required pattern="[0-9+ ]{8,15}" className="input" placeholder="9876543210" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
          </Field>
        </div>

        <h2 className="mt-8 mb-3 font-bold text-royal-900">Preferences</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Theme">
            <select className="input" value={prefs.theme} onChange={(e) => setPrefs({ ...prefs, theme: e.target.value })}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </Field>
          <Field label="Language">
            <select className="input" value={prefs.appLanguage} onChange={(e) => setPrefs({ ...prefs, appLanguage: e.target.value })}>
              {["english", "hindi", "telugu", "tamil", "kannada"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium text-slate-600">
            <input type="checkbox" className="h-4 w-4 accent-royal-500" checked={prefs.notifications} onChange={(e) => setPrefs({ ...prefs, notifications: e.target.checked })} />
            Notifications
          </label>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <ServiceTag name="user-service · POST /api/users/register" />
          <button className="btn-primary" disabled={register.isPending}>
            {register.isPending && <Spinner className="h-4 w-4 text-white" />} Create profile
          </button>
        </div>
      </motion.form>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <RequireAuth needsProfile={false}>
      <Suspense>
        <Onboarding />
      </Suspense>
    </RequireAuth>
  );
}
