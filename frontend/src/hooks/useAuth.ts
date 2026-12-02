"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getData } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import type { User } from "@/types";

/**
 * Sends visitors to /login (and back here afterwards) when they aren't signed in,
 * or aren't an admin when `admin` is set. `ready` is true once it's safe to render.
 *
 * The user saved in the browser is re-fetched once per visit, so a change such as
 * being added to ADMIN_PHONES takes effect without logging out and in again.
 */
export function useRequireAuth({ admin = false } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const { token, user, hydrated, verified, setUser, setVerified } = useAuthStore();

  useEffect(() => {
    if (!hydrated || !token || verified) return;
    let cancelled = false;
    getData<User>("/auth/me")
      .then((fresh) => {
        if (!cancelled) setUser(fresh);
      })
      .catch(() => {
        // A 401 logs out via the API interceptor; other errors keep the saved user.
      })
      .finally(() => {
        if (!cancelled) setVerified();
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, token, verified, setUser, setVerified]);

  const settled = hydrated && (!token || verified);
  const allowed = Boolean(token && user && (!admin || user.isAdmin));

  useEffect(() => {
    if (!settled || allowed) return;
    if (token && admin) router.replace("/");
    else router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
  }, [settled, allowed, token, admin, pathname, router]);

  return { ready: settled && allowed, user };
}
