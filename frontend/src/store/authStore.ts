import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, UserRole } from '../types/api'

interface AuthState {
  jwt: string | null
  refreshToken: string | null
  role: UserRole | null
  user: User | null
  setTokens: (jwt: string, refreshToken: string, role: UserRole | null) => void
  setUser: (user: User) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      jwt: null,
      refreshToken: null,
      role: null,
      user: null,
      setTokens: (jwt, refreshToken, role) => set({ jwt, refreshToken, role }),
      setUser: (user) => set((s) => ({ user, role: user.role ?? s.role })),
      logout: () => set({ jwt: null, refreshToken: null, role: null, user: null }),
    }),
    { name: 'salon-auth' },
  ),
)
