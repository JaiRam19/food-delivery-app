"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ApiError } from "./api";
import { userApi } from "./services";
import type { UserDto } from "./types";

/**
 * The user-service profile linked to the logged-in Keycloak user (GET /api/users/me).
 * data === null  -> signed in, but no profile yet (show onboarding).
 */
export function useMe() {
  const { status } = useSession();
  return useQuery<UserDto | null>({
    queryKey: ["me"],
    enabled: status === "authenticated",
    staleTime: 5 * 60_000,
    retry: (count, e) => !(e instanceof ApiError && e.status < 500) && count < 2,
    queryFn: async () => {
      try {
        return await userApi.me();
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });
}

export function useRoles() {
  const { data } = useSession();
  const roles = data?.roles ?? [];
  return {
    roles,
    isAdmin: roles.includes("ROLE_ADMIN"),
    isUser: roles.includes("ROLE_USER"),
    has: (r: string) => roles.includes(r),
  };
}

/** Re-renders every `ms` (used by the live delivery tracker). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** True after the first client render (avoids hydration mismatches with localStorage state). */
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true, // client
    () => false, // server / prerender
  );
}
