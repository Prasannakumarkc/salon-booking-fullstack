import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { salonsApi } from '../api/salons'
import { categoriesApi } from '../api/categories'
import { servicesApi } from '../api/services'
import { bookingsApi } from '../api/bookings'
import { notificationsApi } from '../api/notifications'
import { reviewsApi } from '../api/reviews'
import { usersApi } from '../api/users'
import type { BookingStatus, ReviewRequest, SalonInput, ServiceInput, ServiceOffering, User } from '../types/api'
import { useAuthStore } from '../store/authStore'

export const qk = {
  profile: ['profile'] as const,
  salons: (q?: string) => ['salons', q ?? ''] as const,
  salon: (id: number) => ['salon', id] as const,
  mySalon: ['my-salon'] as const,
  categories: (salonId: number) => ['categories', salonId] as const,
  services: (salonId: number) => ['services', salonId] as const,
  servicesByIds: (ids: number[]) => ['services-by-ids', [...ids].sort((a, b) => a - b).join(',')] as const,
  myBookings: ['bookings', 'mine'] as const,
  salonBookings: ['bookings', 'salon'] as const,
  slots: (salonId: number, date: string) => ['slots', salonId, date] as const,
  userNotifications: (userId: number) => ['notifications', 'user', userId] as const,
  salonNotifications: (salonId: number) => ['notifications', 'salon', salonId] as const,
  reviews: (salonId: number) => ['reviews', salonId] as const,
  user: (id: number) => ['user', id] as const,
}

// ---------- user ----------
export const useProfile = () => {
  const jwt = useAuthStore((s) => s.jwt)
  return useQuery({ queryKey: qk.profile, queryFn: usersApi.profile, enabled: !!jwt })
}

export const useUser = (id?: number) =>
  useQuery({ queryKey: qk.user(id ?? 0), queryFn: () => usersApi.byId(id!), enabled: !!id, staleTime: 5 * 60_000 })

export const useUpdateProfile = () => {
  const qc = useQueryClient()
  const setUser = useAuthStore((s) => s.setUser)
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<User> }) => usersApi.update(id, body),
    onSuccess: (u) => {
      setUser(u)
      qc.invalidateQueries({ queryKey: qk.profile })
    },
  })
}

// ---------- salons ----------
export const useSalons = (q?: string) =>
  useQuery({ queryKey: qk.salons(q), queryFn: () => (q ? salonsApi.search(q) : salonsApi.list()) })

export const useSalon = (id: number) => useQuery({ queryKey: qk.salon(id), queryFn: () => salonsApi.byId(id), enabled: !!id })

export const useMySalon = () => useQuery({ queryKey: qk.mySalon, queryFn: salonsApi.mine, retry: false })

export const useSaveSalon = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: SalonInput & { ownerId?: number } }) =>
      id ? salonsApi.update(id, { ...body, ownerId: body.ownerId! }) : salonsApi.create(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mySalon })
      qc.invalidateQueries({ queryKey: ['salons'] })
    },
  })
}

// ---------- categories ----------
export const useCategories = (salonId?: number) =>
  useQuery({ queryKey: qk.categories(salonId ?? 0), queryFn: () => categoriesApi.bySalon(salonId!), enabled: !!salonId })

export const useCreateCategory = (salonId?: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: categoriesApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.categories(salonId ?? 0) }),
  })
}

export const useDeleteCategory = (salonId?: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: categoriesApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.categories(salonId ?? 0) }),
  })
}

// ---------- services ----------
export const useServices = (salonId?: number) =>
  useQuery({ queryKey: qk.services(salonId ?? 0), queryFn: () => servicesApi.bySalon(salonId!), enabled: !!salonId })

export const useServicesByIds = (ids: number[]) =>
  useQuery({ queryKey: qk.servicesByIds(ids), queryFn: () => servicesApi.byIds(ids), enabled: ids.length > 0, staleTime: 5 * 60_000 })

export const useCreateService = (salonId?: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ServiceInput) => servicesApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.services(salonId ?? 0) }),
  })
}

export const useUpdateService = (salonId?: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<ServiceOffering> }) => servicesApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.services(salonId ?? 0) }),
  })
}

// ---------- bookings ----------
export const useMyBookings = () => useQuery({ queryKey: qk.myBookings, queryFn: bookingsApi.mine })
export const useSalonBookings = (enabled = true) =>
  useQuery({ queryKey: qk.salonBookings, queryFn: bookingsApi.forMySalon, enabled })

export const useBookedSlots = (salonId: number, date: string) =>
  useQuery({ queryKey: qk.slots(salonId, date), queryFn: () => bookingsApi.bookedSlots(salonId, date), enabled: !!salonId && !!date })

export const useUpdateBookingStatus = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: BookingStatus }) => bookingsApi.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  })
}

// ---------- notifications ----------
export const useUserNotifications = (userId?: number) =>
  useQuery({
    queryKey: qk.userNotifications(userId ?? 0),
    queryFn: () => notificationsApi.forUser(userId!),
    enabled: !!userId,
    refetchInterval: 60_000,
  })

export const useSalonNotifications = (salonId?: number) =>
  useQuery({
    queryKey: qk.salonNotifications(salonId ?? 0),
    queryFn: () => notificationsApi.forSalon(salonId!),
    enabled: !!salonId,
    refetchInterval: 60_000,
  })

export const useMarkNotificationRead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

// ---------- reviews ----------
export const useReviews = (salonId: number) =>
  useQuery({ queryKey: qk.reviews(salonId), queryFn: () => reviewsApi.bySalon(salonId), enabled: !!salonId })

export const useSaveReview = (salonId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: ReviewRequest }) =>
      id ? reviewsApi.update(id, body) : reviewsApi.create(salonId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.reviews(salonId) }),
  })
}

export const useDeleteReview = (salonId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: reviewsApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.reviews(salonId) }),
  })
}
