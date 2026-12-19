import { http } from './client'
import type { Salon, SalonInput } from '../types/api'

export const salonsApi = {
  list: () => http.get<Salon[]>('/api/salons'),
  search: (q: string) => http.get<Salon[]>('/api/salons/search', { params: { city: q } }),
  byId: (id: number) => http.get<Salon>(`/api/salons/${id}`),
  mine: () => http.get<Salon>('/api/salons/owner'),
  create: (body: SalonInput) => http.post<Salon>('/api/salons', body),
  // Backend checks body.ownerId against the logged-in user, so ownerId must be sent.
  update: (id: number, body: SalonInput & { ownerId: number }) => http.put<Salon>(`/api/salons/${id}`, body),
}
