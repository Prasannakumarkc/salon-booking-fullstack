// TypeScript mirrors of the Spring Boot DTOs / entities.
// LocalDateTime -> "YYYY-MM-DDTHH:mm:ss", LocalTime -> "HH:mm:ss" (no time zone).

export type UserRole = 'CUSTOMER' | 'SALON_OWNER' | 'ADMIN'

export interface User {
  id: number
  fullName: string
  username: string
  email: string
  phone?: string | null
  role: UserRole
  createdAt?: string
  updatedAt?: string
}

export interface SignupRequest {
  fullName: string
  email: string
  username: string
  password: string
  role: UserRole
}

export interface LoginRequest {
  email: string
  password: string
}

export interface AuthResponse {
  jwt: string
  refreshToken: string
  message?: string
  title?: string
  role?: UserRole | null
}

export interface Salon {
  id: number
  name: string
  images: string[]
  address: string
  phoneNumber: string
  email: string
  city: string
  ownerId: number
  openTime: string
  closeTime: string
}

export type SalonInput = Omit<Salon, 'id' | 'ownerId'> & { ownerId?: number }

export interface Category {
  id: number
  name: string
  image?: string | null
  salonId: number
}

export interface ServiceOffering {
  id: number
  name: string
  description: string
  price: number
  duration: number
  salonId: number
  categoryId: number
  image?: string | null
}

/** Body for POST /api/service-offering/salon-owner (note: `category`, not `categoryId`). */
export interface ServiceInput {
  name: string
  description: string
  price: number
  duration: number
  category: number
  image?: string
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED'

export interface Booking {
  id: number
  salonId: number
  customerId: number
  startTime: string
  endTime: string
  serviceIds: number[]
  status: BookingStatus
  totalPrice: number
}

export interface BookingRequest {
  startTime: string
  serviceIds: number[]
}

export interface BookingSlot {
  startTime: string
  endTime: string
}

export type PaymentMethod = 'RAZORPAY' | 'STRIPE'

export interface PaymentLinkResponse {
  payment_link_url: string
  getPayment_link_id?: string | null
}

export interface Notification {
  id: number
  type: string
  description: string
  isRead: boolean
  userId: number
  bookingId: number
  salonId: number
  createdAt?: string | null
}

export interface Review {
  id: number
  reviewText: string
  rating: number
  salonId: number
  userId: number
  createdAt?: string | null
}

export interface ReviewRequest {
  reviewText: string
  rating: number
}

/** Shape returned by user-service GlobalExceptionHandler (with HTTP 200!). */
export interface ExceptionResponse {
  message: string
  error: string
  timestamp: string
}
