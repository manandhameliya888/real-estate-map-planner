'use client';

import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  orgId: string;
  plan: string;
};

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  /** True once the saved session has been read from localStorage. */
  hydrated: boolean;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => void;
  markHydrated: () => void;
};

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      hydrated: false,
      setSession: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: 'plotplanner-auth',
      partialize: (s) => ({ token: s.token, user: s.user }),
      // localStorage is synchronous, so this can run while the store is still being
      // created — use the state handed to us rather than the `useAuth` binding.
      onRehydrateStorage: (state) => () => state.markHydrated(),
    },
  ),
);

/**
 * True when it is safe to read the session in render: on the client, after mount,
 * with localStorage loaded. Avoids server/client markup mismatches.
 */
export function useAuthReady() {
  const hydrated = useAuth((s) => s.hydrated);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && hydrated;
}
