import { http } from './client'
import type { Review, ReviewRequest } from '../types/api'

export const reviewsApi = {
  bySalon: (salonId: number) => http.get<Review[]>(`/api/reviews/salon/${salonId}`),
  create: (salonId: number, body: ReviewRequest) => http.post<Review>(`/api/reviews/salon/${salonId}`, body),
  update: (id: number, body: ReviewRequest) => http.put<Review>(`/api/reviews/${id}`, body),
  remove: (id: number) => http.delete<{ message: string }>(`/api/reviews/${id}`),
}
