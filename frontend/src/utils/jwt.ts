import { jwtDecode } from 'jwt-decode'
import type { UserRole } from '../types/api'

interface KeycloakToken {
  exp?: number
  email?: string
  preferred_username?: string
  realm_access?: { roles?: string[] }
  resource_access?: Record<string, { roles?: string[] }>
}

const APP_ROLES: UserRole[] = ['ADMIN', 'SALON_OWNER', 'CUSTOMER']

/** Reads the app role from Keycloak realm/client roles (same logic as the gateway KeycloakConverter). */
export function roleFromJwt(jwt: string): UserRole | null {
  try {
    const t = jwtDecode<KeycloakToken>(jwt)
    const roles = new Set<string>()
    t.realm_access?.roles?.forEach((r) => roles.add(r.toUpperCase()))
    Object.values(t.resource_access ?? {}).forEach((c) => c.roles?.forEach((r) => roles.add(r.toUpperCase())))
    return APP_ROLES.find((r) => roles.has(r)) ?? null
  } catch {
    return null
  }
}

export function isJwtExpired(jwt: string): boolean {
  try {
    const { exp } = jwtDecode<KeycloakToken>(jwt)
    return exp ? exp * 1000 < Date.now() : false
  } catch {
    return true
  }
}
