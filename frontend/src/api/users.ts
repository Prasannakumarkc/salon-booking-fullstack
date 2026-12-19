import { http } from './client'
import type { User } from '../types/api'

export const usersApi = {
  profile: () => http.get<User>('/api/users/profile'),
  byId: (id: number) => http.get<User>(`/api/users/${id}`),
  update: (id: number, body: Partial<User>) => http.put<User>(`/api/users/${id}`, body),
}
