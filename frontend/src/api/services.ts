import { http } from './client'
import type { ServiceInput, ServiceOffering } from '../types/api'

export const servicesApi = {
  bySalon: (salonId: number, categoryId?: number) =>
    http.get<ServiceOffering[]>(`/api/service-offering/salon/${salonId}`, { params: categoryId ? { categoryId } : {} }),
  byId: (id: number) => http.get<ServiceOffering>(`/api/service-offering/${id}`),
  byIds: (ids: number[]) =>
    ids.length ? http.get<ServiceOffering[]>(`/api/service-offering/list/${ids.join(',')}`) : Promise.resolve([]),
  create: (body: ServiceInput) => http.post<ServiceOffering>('/api/service-offering/salon-owner', body),
  update: (id: number, body: Partial<ServiceOffering>) =>
    http.put<ServiceOffering>(`/api/service-offering/salon-owner/${id}`, body),
}
