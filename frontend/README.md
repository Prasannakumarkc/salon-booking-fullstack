# GlowUp salon booking frontend

React frontend for the salon booking microservices in this folder. It talks only to the
Spring Cloud Gateway (`http://localhost:5000`).

Design document: https://claude.ai/artifact/KfbMJft7BkHxvHDD92VjCr

## Stack

Vite · React 19 · TypeScript · React Router · TanStack Query · Zustand · Axios · MUI ·
React Hook Form + Zod · Day.js · notistack · jwt-decode

## Run

1. Start MySQL, RabbitMQ, Keycloak (8080), `eureka-server`, the services and `gateway-server` (5000).
2. In this folder:

   ```bash
   npm install
   npm run dev      # http://localhost:3000
   ```

The dev server is pinned to port **3000** because the gateway CORS config allows it and
payment-service redirects to `http://localhost:3000/payment-success/{orderId}` after payment.
Change the gateway URL in `.env` (`VITE_API_BASE_URL`).

Other scripts: `npm run build`, `npm run preview`, `npm run lint`.

## Structure

```
src/
  api/          one module per backend service + client.ts (token, refresh, error handling)
  hooks/        TanStack Query hooks (queries.ts) and useAuth
  store/        authStore (persisted jwt, refresh token, role, user)
  types/        DTO types mirroring the Java classes
  components/   layout (AppShell, OwnerLayout), route guards, shared UI
  pages/        auth/, customer/, owner/, payment/
  utils/        formatting, JWT role decoding, slot calculation
```

## Roles and pages

- **Customer:** salons list and search, salon detail (services by category, reviews),
  booking with free-slot picker and Razorpay/Stripe payment, my bookings (cancel),
  notifications, profile.
- **Salon owner:** dashboard (computed stats, today's appointments), salon setup/settings,
  categories, services, bookings (confirm/cancel), notifications.

## Backend notes

The frontend works around these backend behaviours (details in the design doc):

- user-service returns errors as HTTP 200 `{message, error, timestamp}`; the Axios client treats them as errors.
- `/auth/login` returns no role, so the role is read from the JWT client roles.
- The refresh-token endpoint always uses the password grant, so refresh fails and the user is logged out.
- `GET /api/bookings/report` returns `null`; the owner dashboard computes stats from `/api/bookings/salon`.
- Editing a service fails until `ServiceOfferingServiceImpl.updateService`'s inverted null check is fixed.
