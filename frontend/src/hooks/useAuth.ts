"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { postData } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import type { User } from "@/types";

let inFlight: Promise<void> | null = null;

/**
 * Swaps the saved token for a fresh one and reloads the user (including isAdmin)
 * from the server. Runs at most once at a time; a 401 logs out via the API client.
 */
function refreshSession() {
  inFlight ??= postData<{ token: string; user: User }>("/auth/refresh")
    .then(({ token, user }) => {
      // Ignore the result if the user logged out while the request was running.
      if (useAuthStore.getState().token) useAuthStore.getState().setSession(token, user);
    })
    .catch(() => {
      // Network or server error: keep the saved session and try again next visit.
    })
    .finally(() => {
      useAuthStore.getState().setVerified();
      inFlight = null;
    });
  return inFlight;
}

/** Re-checks the saved session with the server once per visit. */
export function useSessionRefresh() {
  const { token, hydrated, verified } = useAuthStore();
  useEffect(() => {
    if (hydrated && token && !verified) void refreshSession();
  }, [hydrated, token, verified]);
}

/**
 * Sends visitors to /login (and back here afterwards) when they aren't signed in,
 * or aren't an admin when `admin` is set. `ready` is true once it's safe to render.
 * Access is decided after the session has been refreshed, so a role granted on the
 * server (e.g. admin) works without logging out and in again. The API checks every
 * admin request against the database regardless of what the browser thinks.
 */
export function useRequireAuth({ admin = false } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const { token, user, hydrated, verified } = useAuthStore();
  useSessionRefresh();

  const settled = hydrated && (!token || verified);
  const allowed = Boolean(token && user && (!admin || user.isAdmin));

  useEffect(() => {
    if (!settled || allowed) return;
    if (token && admin) router.replace("/");
    else router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
  }, [settled, allowed, token, admin, pathname, router]);

  return { ready: settled && allowed, user };
}
