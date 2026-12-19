import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '../../store/authStore'
import type { UserRole } from '../../types/api'
import { homeFor } from '../../hooks/useAuth'

export function RequireAuth() {
  const jwt = useAuthStore((s) => s.jwt)
  const location = useLocation()
  if (!jwt) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}

export function RequireRole({ roles }: { roles: UserRole[] }) {
  const role = useAuthStore((s) => s.role)
  if (!role || !roles.includes(role)) return <Navigate to={homeFor(role)} replace />
  return <Outlet />
}

export function GuestOnly() {
  const { jwt, role } = useAuthStore()
  if (jwt) return <Navigate to={homeFor(role)} replace />
  return <Outlet />
}
