import { http } from './client'
import type { Category } from '../types/api'

export const categoriesApi = {
  bySalon: (salonId: number) => http.get<Category[]>(`/api/categories/salon/${salonId}`),
  byId: (id: number) => http.get<Category>(`/api/categories/${id}`),
  create: (body: { name: string; image?: string }) => http.post<Category>('/api/categories/salon-owner', body),
  remove: (id: number) => http.delete<string>(`/api/categories/salon-owner/${id}`),
}
