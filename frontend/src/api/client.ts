import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '../store/authStore'
import type { AuthResponse } from '../types/api'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000'

export const api = axios.create({ baseURL: API_BASE_URL, headers: { 'Content-Type': 'application/json' } })

/** Error thrown for every failed call, with a human-readable message. */
export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

// user-service's GlobalExceptionHandler answers errors with HTTP 200 and
// { message, error, timestamp } — treat that shape as a failure.
const isExceptionBody = (d: unknown): d is { message: string; error: string; timestamp: string } =>
  !!d && typeof d === 'object' && !Array.isArray(d) && 'error' in d && 'timestamp' in d && 'message' in d &&
  !('jwt' in d) && !('id' in d)

api.interceptors.request.use((config) => {
  const { jwt } = useAuthStore.getState()
  if (jwt && !config.url?.startsWith('/auth/')) config.headers.Authorization = `Bearer ${jwt}`
  return config
})

// ---- refresh-on-401 with a queue so parallel requests refresh only once ----
let refreshing: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const { refreshToken, role, setTokens, logout } = useAuthStore.getState()
  if (!refreshToken) throw new ApiError('Session expired, please log in again.', 401)
  try {
    // Plain axios call: must not go through the interceptors above.
    const { data } = await axios.get<AuthResponse>(
      `${API_BASE_URL}/auth/access-token/refresh-token/${encodeURIComponent(refreshToken)}`,
    )
    if (!data?.jwt || isExceptionBody(data)) throw new Error('refresh failed')
    setTokens(data.jwt, data.refreshToken ?? refreshToken, role)
    return data.jwt
  } catch {
    logout()
    throw new ApiError('Session expired, please log in again.', 401)
  }
}

api.interceptors.response.use(
  (res) => {
    if (isExceptionBody(res.data)) {
      return Promise.reject(new ApiError(res.data.message || 'Request failed', 400))
    }
    return res
  },
  async (error: AxiosError<{ message?: string; error?: string }>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined
    const status = error.response?.status
    if (status === 401 && original && !original._retry && !original.url?.startsWith('/auth/')) {
      original._retry = true
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null
      })
      const jwt = await refreshing
      original.headers.Authorization = `Bearer ${jwt}`
      return api(original)
    }
    return Promise.reject(toApiError(error))
  },
)

function toApiError(error: AxiosError<{ message?: string; error?: string }>): ApiError {
  const status = error.response?.status
  if (!error.response) return new ApiError('Cannot reach the server. Is the gateway running on ' + API_BASE_URL + '?')
  if (status === 401) return new ApiError('Please log in to continue.', 401)
  if (status === 403) return new ApiError("You don't have permission to do that.", 403)
  const body = error.response.data
  const msg = (body && typeof body === 'object' && (body.message || body.error)) || error.message
  return new ApiError(status && status >= 500 && !body?.message ? 'Something went wrong on the server.' : String(msg), status)
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong')

/** Small helpers returning `data` directly. */
export const http = {
  get: <T>(url: string, config?: AxiosRequestConfig) => api.get<T>(url, config).then((r) => r.data),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) => api.post<T>(url, body, config).then((r) => r.data),
  put: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) => api.put<T>(url, body, config).then((r) => r.data),
  patch: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) => api.patch<T>(url, body, config).then((r) => r.data),
  delete: <T>(url: string, config?: AxiosRequestConfig) => api.delete<T>(url, config).then((r) => r.data),
}
