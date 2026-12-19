# Architecture

This document explains how the pieces of the Salon Booking Platform fit together and what happens
on the main request paths.

## Overview

The system is split into small Spring Boot services, each owning one business area and its own
MySQL schema. A React single-page app talks only to the API gateway.

| Concern | How it is handled |
|---|---|
| Entry point | **Spring Cloud Gateway** (`:5000`) routes `/api/**` and `/auth/**` to services |
| Discovery | **Eureka** (`:8070`): every service registers; the gateway and Feign clients resolve `lb://SERVICE-NAME` |
| Authentication | **Keycloak** issues JWTs. `user-service` creates users and fetches tokens; the gateway validates every token against Keycloak's JWKS endpoint |
| Authorization | Keycloak client roles `CUSTOMER`, `SALON_OWNER`, `ADMIN`; services read the user from the token through `user-service` |
| Sync communication | **OpenFeign** clients between services |
| Async communication | **RabbitMQ** queues `booking-queue` and `notification-queue` |
| Persistence | **MySQL**, one database per service, JPA/Hibernate with `ddl-auto: update` |
| Payments | **Razorpay** payment links (test mode) or **Stripe** Checkout |

## Service dependencies

```mermaid
flowchart TB
    booking[booking-service] --> user[user-service]
    booking --> salon[saloon-service]
    booking --> offering[service-offering]
    booking --> category[category-service]
    booking --> payment[payment-service]
    payment --> user
    payment --> salon
    payment --> offering
    payment --> category
    offering --> user
    offering --> salon
    offering --> category
    category --> user
    category --> salon
    salon --> user
    review --> user
    review --> salon
    notifications --> booking
```

Arrows are Feign calls. Almost every service calls `user-service` with the caller's JWT to get the
current user (`GET /api/users/profile`).

## Request flows

### Signup and login

```mermaid
sequenceDiagram
    participant UI as React app
    participant GW as Gateway
    participant US as user-service
    participant KC as Keycloak
    UI->>GW: POST /auth/signup {fullName, email, username, password, role}
    GW->>US: forward (public route)
    US->>KC: admin token, create user, assign client role
    US->>US: save user in userdb
    UI->>GW: POST /auth/login {email, password}
    GW->>US: forward
    US->>KC: password grant (salon-booking-client)
    KC-->>US: access + refresh token
    US-->>UI: {jwt, refreshToken, role}
    Note over UI: Token kept in a Zustand store and sent as<br/>Authorization: Bearer on every request
```

### Booking and payment

```mermaid
sequenceDiagram
    participant UI as React app
    participant BS as booking-service
    participant PS as payment-service
    participant RZ as Razorpay
    participant MQ as RabbitMQ
    participant NS as notifications
    UI->>BS: GET /api/bookings/slots/salon/{id}/date/{date}
    UI->>BS: POST /api/bookings?salonId&paymentMethod {startTime, serviceIds}
    BS->>BS: load user, salon and services (Feign), check opening hours and overlaps
    BS->>BS: save booking (PENDING)
    BS->>PS: POST /api/payments/create
    PS->>RZ: create payment link
    PS-->>UI: {payment_link_url}
    UI->>RZ: customer pays
    RZ-->>UI: redirect to /payment-success/{orderId}?razorpay_payment_id...
    UI->>PS: PATCH /api/payments/proceed?paymentId&paymentLinkId
    PS->>RZ: verify payment
    PS->>MQ: booking-queue (PaymentOrder)
    PS->>MQ: notification-queue
    MQ->>BS: mark booking CONFIRMED
    MQ->>NS: create notification for customer and salon
```

If the customer does not pay, the booking stays `PENDING`; the salon owner can still confirm or
cancel it from the dashboard (`PUT /api/bookings/{id}/status`).

### Booking statuses

`PENDING` → `CONFIRMED` (payment succeeded or owner confirmed) or `CANCELLED` (customer or owner).

## Frontend

`frontend` is a Vite + React 19 + TypeScript app.

| Folder | Purpose |
|---|---|
| `src/api` | Axios client (adds the JWT, handles 401) and one module per backend service |
| `src/store` | Zustand auth store (token, role, user) persisted to local storage |
| `src/hooks` | TanStack Query hooks for server state |
| `src/pages/auth` | Login and signup |
| `src/pages/customer` | Salon list, salon detail, booking, my bookings, reviews, notifications, profile |
| `src/pages/owner` | Dashboard, salon, categories, services, bookings, notifications |
| `src/pages/payment` | Payment success and cancel pages |
| `src/components` | Layout, route guards by role, shared cards and dialogs |

Routes are guarded by role: customers see `/salons`, `/bookings`, `/profile`; salon owners see
`/owner/**`.

## Design decisions

- **Database per service** keeps services independently deployable; data from other services is
  fetched through Feign rather than joined in SQL.
- **Gateway-level JWT validation** means services stay simple and are not exposed directly.
- **Events after payment** decouple payment from booking and notifications: if notifications is
  down, payments still complete and the message waits in the queue.
- **Secrets outside the code**: every secret is read from an environment variable, with a
  git-ignored `application-secrets.yml` for local development.

## Known limitations

- Services call each other without circuit breakers or retries.
- There is no payment webhook; confirmation depends on the redirect back to the frontend.
- Keycloak uses the `master` realm in development; a dedicated realm is recommended for production.
- Automated tests are minimal.
