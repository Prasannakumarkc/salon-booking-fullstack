import { http } from './client'
import type { AuthResponse, LoginRequest, SignupRequest } from '../types/api'

export const authApi = {
  login: (body: LoginRequest) => http.post<AuthResponse>('/auth/login', body),
  signup: (body: SignupRequest) => http.post<AuthResponse>('/auth/signup', body),
}
