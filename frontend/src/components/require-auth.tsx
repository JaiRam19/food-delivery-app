"use client";

import { signIn, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe, useRoles } from "@/lib/hooks";
import { EmptyState, ErrorState, PageLoader } from "./ui";

/**
 * Guards a page:
 *  - not signed in        -> Keycloak login
 *  - no user-service row  -> /onboarding (when needsProfile)
 *  - missing ROLE_ADMIN   -> "no access" (when admin)
 */
export function RequireAuth({
  children,
  needsProfile = true,
  admin = false,
}: {
  children: React.ReactNode;
  needsProfile?: boolean;
  admin?: boolean;
}) {
  const { status, data } = useSession();
  const me = useMe();
  const { isAdmin } = useRoles();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (status === "unauthenticated" || data?.error) signIn(undefined, { callbackUrl: path }) /* -> /login?callbackUrl=... */;
  }, [status, data?.error, path]);

  useEffect(() => {
    if (needsProfile && me.data === null) router.replace(`/onboarding?next=${encodeURIComponent(path)}`);
  }, [needsProfile, me.data, router, path]);

  if (status !== "authenticated") return <PageLoader text="Checking your session…" />;
  if (admin && !isAdmin)
    return (
      <div className="container-page py-16">
        <EmptyState emoji="🔒" title="Admins only" text="Your Keycloak account doesn't have ROLE_ADMIN." />
      </div>
    );
  if (needsProfile) {
    if (me.isLoading || me.data === null) return <PageLoader text="Loading your profile…" />;
    if (me.isError)
      return (
        <div className="container-page py-16">
          <ErrorState error={me.error} onRetry={() => me.refetch()} />
        </div>
      );
  }
  return <>{children}</>;
}
