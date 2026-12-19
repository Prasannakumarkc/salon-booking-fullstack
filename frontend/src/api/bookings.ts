import { http } from './client'
import type { Booking, BookingRequest, BookingSlot, BookingStatus, PaymentLinkResponse, PaymentMethod } from '../types/api'

export const bookingsApi = {
  create: (salonId: number, paymentMethod: PaymentMethod, body: BookingRequest) =>
    http.post<PaymentLinkResponse>('/api/bookings', body, { params: { salonId, paymentMethod } }),
  mine: () => http.get<Booking[]>('/api/bookings/customer'),
  forMySalon: () => http.get<Booking[]>('/api/bookings/salon'),
  byId: (id: number) => http.get<Booking>(`/api/bookings/${id}`),
  // The backend reads `date` from the query string (the path segment is ignored), so send both.
  bookedSlots: (salonId: number, date: string) =>
    http.get<BookingSlot[]>(`/api/bookings/slots/salon/${salonId}/date/${date}`, { params: { date } }),
  updateStatus: (id: number, status: BookingStatus) =>
    http.put<Booking>(`/api/bookings/${id}/status`, null, { params: { status } }),
}
