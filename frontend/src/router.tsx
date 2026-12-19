/* eslint-disable react/only-export-components -- route table, not a component module */
import { lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import AppShell from './components/layout/AppShell'
import OwnerLayout from './components/layout/OwnerLayout'
import { RequireAuth, RequireRole, GuestOnly } from './components/guards/Guards'
const LandingPage = lazy(() => import('./pages/LandingPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const SignupPage = lazy(() => import('./pages/auth/SignupPage'))
const SalonListPage = lazy(() => import('./pages/customer/SalonListPage'))
const SalonDetailPage = lazy(() => import('./pages/customer/SalonDetailPage'))
const BookingPage = lazy(() => import('./pages/customer/BookingPage'))
const MyBookingsPage = lazy(() => import('./pages/customer/MyBookingsPage'))
const NotificationsPage = lazy(() => import('./pages/customer/NotificationsPage'))
const ProfilePage = lazy(() => import('./pages/customer/ProfilePage'))
const PaymentSuccessPage = lazy(() => import('./pages/payment/PaymentSuccessPage'))
const PaymentCancelPage = lazy(() => import('./pages/payment/PaymentCancelPage'))
const OwnerDashboardPage = lazy(() => import('./pages/owner/OwnerDashboardPage'))
const OwnerSalonPage = lazy(() => import('./pages/owner/OwnerSalonPage'))
const OwnerCategoriesPage = lazy(() => import('./pages/owner/OwnerCategoriesPage'))
const OwnerServicesPage = lazy(() => import('./pages/owner/OwnerServicesPage'))
const OwnerBookingsPage = lazy(() => import('./pages/owner/OwnerBookingsPage'))
const OwnerNotificationsPage = lazy(() => import('./pages/owner/OwnerNotificationsPage'))

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'signup', element: <SignupPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: 'salons', element: <SalonListPage /> },
          { path: 'salons/:salonId', element: <SalonDetailPage /> },
          { path: 'salons/:salonId/book', element: <BookingPage /> },
          { path: 'bookings', element: <MyBookingsPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'payment-success/:orderId', element: <PaymentSuccessPage /> },
          { path: 'payment-cancel', element: <PaymentCancelPage /> },
          {
            element: <RequireRole roles={['SALON_OWNER', 'ADMIN']} />,
            children: [
              {
                path: 'owner',
                element: <OwnerLayout />,
                children: [
                  { index: true, element: <OwnerDashboardPage /> },
                  { path: 'salon', element: <OwnerSalonPage /> },
                  { path: 'categories', element: <OwnerCategoriesPage /> },
                  { path: 'services', element: <OwnerServicesPage /> },
                  { path: 'bookings', element: <OwnerBookingsPage /> },
                  { path: 'notifications', element: <OwnerNotificationsPage /> },
                ],
              },
            ],
          },
        ],
      },
      { path: 'home', element: <Navigate to="/" replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
