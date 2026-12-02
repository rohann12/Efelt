import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";

interface AuthState {
  token: string | null;
  user: User | null;
  /** False until localStorage has been read; don't redirect before this. */
  hydrated: boolean;
  /** True once the saved user has been re-checked with the server this visit. */
  verified: boolean;
  setSession: (token: string, user: User) => void;
  setUser: (user: User) => void;
  setHydrated: () => void;
  setVerified: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      hydrated: false,
      verified: false,
      setSession: (token, user) => set({ token, user, verified: true }),
      setUser: (user) => set({ user }),
      setHydrated: () => set({ hydrated: true }),
      setVerified: () => set({ verified: true }),
      logout: () => set({ token: null, user: null, verified: false }),
    }),
    {
      name: "felt-auth",
      partialize: (s) => ({ token: s.token, user: s.user }),
      // Runs synchronously inside create(), so use the passed-in state rather than
      // `useAuthStore`, which doesn't exist yet at that point.
      onRehydrateStorage: (state) => () => state.setHydrated(),
    },
  ),
);
