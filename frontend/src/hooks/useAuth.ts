import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { authApi } from '../api/auth'
import { usersApi } from '../api/users'
import { useAuthStore } from '../store/authStore'
import { roleFromJwt } from '../utils/jwt'
import type { AuthResponse, LoginRequest, SignupRequest, UserRole } from '../types/api'

export const homeFor = (role: UserRole | null) => (role === 'SALON_OWNER' ? '/owner' : '/salons')

export function useAuth() {
  const { jwt, role, user, setTokens, setUser, logout: clear } = useAuthStore()
  const qc = useQueryClient()
  const navigate = useNavigate()

  async function completeLogin(res: AuthResponse): Promise<UserRole | null> {
    if (!res?.jwt) throw new Error(res?.message || 'Login failed')
    const r = res.role ?? roleFromJwt(res.jwt)
    setTokens(res.jwt, res.refreshToken, r)
    try {
      const profile = await usersApi.profile()
      if (profile) setUser(profile)
      return profile?.role ?? r
    } catch {
      return r
    }
  }

  return {
    jwt,
    role,
    user,
    isAuthenticated: !!jwt,
    login: async (body: LoginRequest) => completeLogin(await authApi.login(body)),
    signup: async (body: SignupRequest) => completeLogin(await authApi.signup(body)),
    logout: () => {
      clear()
      qc.clear()
      navigate('/login')
    },
  }
}
