# Salon Booking Platform

A full-stack salon booking platform built with a **Spring Boot microservices** backend and a
**React + TypeScript** frontend. Customers find salons, book one or more services in a free time
slot, pay online and leave reviews. Salon owners manage their salon, categories, services and
incoming bookings from a dashboard.

> New to Spring Boot, microservices or React? Start with the
> [beginner's guide](docs/beginner-guide/README.md): every technology, every flow and every
> folder explained step by step, with diagrams.

![Java](https://img.shields.io/badge/Java-17%2B-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4-brightgreen)
![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-Gateway%20%7C%20Eureka%20%7C%20OpenFeign-green)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![Keycloak](https://img.shields.io/badge/Auth-Keycloak-4d4d4d)
![RabbitMQ](https://img.shields.io/badge/Messaging-RabbitMQ-ff6600)
![MySQL](https://img.shields.io/badge/DB-MySQL-4479a1)

---

## Table of contents

- [Features](#features)
- [Architecture](#architecture)
- [Services](#services)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration and secrets](#configuration-and-secrets)
- [Documentation](#documentation)
- [Roadmap](#roadmap)

---

## Features

**Customer**
- Sign up and log in (Keycloak, JWT)
- Browse and search salons by city, filter by category
- Pick several services and book a free slot (overlapping and past slots are blocked)
- Pay through a Razorpay payment link (test mode)
- View, track and cancel bookings
- Rate and review salons, see notifications

**Salon owner**
- Create and edit a salon (hours, address, images)
- Manage categories and services (price, duration, images)
- See bookings with status filters and confirm or cancel them
- Dashboard with earnings and booking stats, live notifications

**Platform**
- Single entry point through an API gateway with JWT validation
- Service discovery and client-side load balancing
- Synchronous calls with OpenFeign, asynchronous events with RabbitMQ
- Database per service

## Architecture

```mermaid
flowchart LR
    UI["React SPA<br/>:3000"] -->|REST + JWT| GW["API Gateway<br/>Spring Cloud Gateway :5000"]
    UI -->|login / signup| GW
    GW -.validates JWT.-> KC["Keycloak<br/>:8080"]
    GW --> US[user-service :5001]
    GW --> SS[saloon-service :5002]
    GW --> CS[category-service :5003]
    GW --> SO[service-offering :5004]
    GW --> BS[booking-service :5005]
    GW --> PS[payment-service :5006]
    GW --> NS[notifications :5007]
    GW --> RS[review :5008]
    US -->|admin API| KC
    BS -->|Feign| SS & SO & US & PS
    PS -->|Feign| US & SS & SO
    PS -->|booking-queue| MQ[(RabbitMQ)]
    PS -->|notification-queue| MQ
    MQ --> BS
    MQ --> NS
    PS --> RZ[Razorpay]
    subgraph Discovery
      EU["Eureka :8070"]
    end
    US & SS & CS & SO & BS & PS & NS & RS & GW -.register.-> EU
```

Each business service owns its own MySQL schema. Services find each other through Eureka and the
gateway routes requests with `lb://SERVICE-NAME`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
for the request flows (login, booking, payment).

## Services

| Service | Port | Responsibility | Database |
|---|---|---|---|
| `eureka-server` | 8070 | Service registry | - |
| `gateway-server` | 5000 | Routing, JWT validation, CORS | - |
| `user-service` | 5001 | Signup/login through Keycloak, user profiles | `userdb_yt` |
| `saloon-service` | 5002 | Salons, search, owner's salon | `salondb_yt` |
| `category-service` | 5003 | Service categories per salon | `categorydb_yt` |
| `service-offering` | 5004 | Services (price, duration) per salon | `servicesdb_yt` |
| `booking-service` | 5005 | Bookings, free slots, salon reports | `bookingdb_yt` |
| `payment-service` | 5006 | Razorpay / Stripe payment links, payment events | `paymentdb_yt` |
| `notifications` | 5007 | User and salon notifications | `notificationdb_yt` |
| `review` | 5008 | Salon reviews and ratings | `reviewdb_yt` |
| `frontend` | 3000 | React single-page app | - |

Full endpoint list: [docs/API.md](docs/API.md).

## Tech stack

| Layer | Technologies |
|---|---|
| Backend | Java 17+, Spring Boot 3.4, Spring Web, Spring Data JPA, Spring Cloud Gateway, Netflix Eureka, OpenFeign, Spring AMQP, Lombok |
| Security | Keycloak (OAuth2 / OpenID Connect), JWT resource server on the gateway, role-based access (`CUSTOMER`, `SALON_OWNER`, `ADMIN`) |
| Messaging | RabbitMQ |
| Data | MySQL 8 (one schema per service) |
| Payments | Razorpay payment links (test mode), Stripe Checkout |
| Frontend | React 19, TypeScript, Vite, React Router, TanStack Query, Zustand, Axios, MUI, React Hook Form + Zod, Day.js |
| DevOps | Docker, Docker Compose, Maven |

## Project structure

```
salon-booking-fullstack/
├── backend/                  # Spring Boot microservices (one Maven project each)
│   ├── eureka-server/        # Service registry
│   ├── gateway-server/       # API gateway
│   ├── user-service/         # Auth + users (Keycloak)
│   ├── saloon-service/       # Salons
│   ├── category-service/     # Categories
│   ├── service-offering/     # Services offered by salons
│   ├── booking-service/      # Bookings and slots
│   ├── payment-service/      # Payments (Razorpay / Stripe)
│   ├── notifications/        # Notifications
│   └── review/               # Reviews
├── frontend/                 # React + TypeScript SPA
├── docs/                     # Architecture, API, setup and beginner's guide
├── scripts/                  # Build helper
├── docker-compose.yml        # Containers for the whole system
├── .env.example              # Template for docker-compose's .env
└── README.md
```

Every Spring Boot module follows the same layout:
`controller` → `service` (interface + `impl`) → `repository` → `modal` (entities), with `payload`
DTOs, `mapper`s and Feign `client`s.

## Getting started

### Prerequisites

- JDK 17 or newer, Maven 3.9+ (or IntelliJ's bundled Maven)
- Node.js 20+ and npm
- MySQL 8 running on `localhost:3306`
- Docker (for Keycloak and RabbitMQ)

### 1. Start the infrastructure

```bash
# RabbitMQ (management UI on http://localhost:15672, guest/guest)
docker run -d --name salon-rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management

# Keycloak (admin console on http://localhost:8080)
docker run -d --name salon-keycloak -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:26.0 start-dev
```

Then configure Keycloak once, as described in [docs/LOCAL-SETUP.md](docs/LOCAL-SETUP.md#keycloak-setup):
a confidential client `salon-booking-client` with the client roles `CUSTOMER`, `SALON_OWNER`
and `ADMIN`.

### 2. Add your secrets

In every backend module that needs them, copy the example file and fill in your values:

```bash
cp backend/user-service/src/main/resources/application-secrets.example.yml \
   backend/user-service/src/main/resources/application-secrets.yml
```

See [Configuration and secrets](#configuration-and-secrets) below.

### 3. Start the backend

Start the services in this order (from your IDE, or with `mvn spring-boot:run` in each module):

1. `eureka-server`
2. `user-service`, `saloon-service`, `category-service`, `service-offering`,
   `booking-service`, `payment-service`, `notifications`, `review`
3. `gateway-server` (last)

Open http://localhost:8070 and check that all 9 applications are registered.

### 4. Start the frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev        # http://localhost:3000
```

## Configuration and secrets

No secrets are stored in the code. Each module reads them from environment variables, with a
git-ignored `application-secrets.yml` file as a local fallback (loaded through
`spring.config.import`).

| Variable | Used by | Description |
|---|---|---|
| `DB_USERNAME` / `DB_PASSWORD` | all services with a database | MySQL credentials (`DB_USERNAME` defaults to `root`) |
| `KEYCLOAK_CLIENT_SECRET` | user-service | Secret of the `salon-booking-client` client |
| `KEYCLOAK_CLIENT_UUID` | user-service | Internal id (UUID) of that client, used to assign roles |
| `KEYCLOAK_ADMIN_USERNAME` / `KEYCLOAK_ADMIN_PASSWORD` | user-service | Keycloak admin user that creates accounts |
| `RAZORPAY_API_KEY` / `RAZORPAY_API_SECRET` | payment-service | Razorpay test-mode keys |
| `STRIPE_API_KEY` | payment-service | Stripe secret key (optional) |
| `MYSQL_ROOT_PASSWORD` | docker-compose | Root password for the MySQL containers (`.env` at the project root) |
| `VITE_API_BASE_URL` | frontend | Gateway URL (`frontend/.env`) |

## Documentation

- **[Beginner's guide: how this project was built, step by step](docs/beginner-guide/README.md)** (for freshers learning Java full-stack, with diagrams)
- [Architecture and request flows](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Local setup guide (IntelliJ + VS Code, Keycloak, troubleshooting)](docs/LOCAL-SETUP.md)
- [Frontend README](frontend/README.md)

## Roadmap

- Admin area (manage users and salons)
- Payment webhook to confirm bookings automatically
- Centralized config (Spring Cloud Config) and distributed tracing
- Resilience4j circuit breakers on Feign clients
- Unit and integration tests, CI pipeline with GitHub Actions
- Kubernetes manifests
