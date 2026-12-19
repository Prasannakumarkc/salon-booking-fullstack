import { http } from './client'
import type { Notification } from '../types/api'

export const notificationsApi = {
  forUser: (userId: number) => http.get<Notification[]>(`/api/notifications/user/${userId}`),
  forSalon: (salonId: number) => http.get<Notification[]>(`/api/notifications/salon-owner/salon/${salonId}`),
  markRead: (id: number) => http.put<Notification>(`/api/notifications/${id}/read`),
}
