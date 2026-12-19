# Local setup guide

Step-by-step instructions to run the whole platform on one machine, from an IDE (IntelliJ IDEA
for the backend, VS Code for the frontend) or from the command line.

## 1. Prerequisites

| Tool | Version | Notes |
|---|---|---|
| JDK | 17 or newer | Tested with JDK 21 |
| Maven | 3.9+ | IntelliJ ships one; each module can also use `mvn` directly |
| Node.js | 20+ | With npm |
| MySQL | 8.x | Running on `localhost:3306` |
| Docker | Any recent | For Keycloak and RabbitMQ |

## 2. MySQL

The services connect as `root` (override with `DB_USERNAME`) to these databases. Most are
created automatically; create the others once:

```sql
CREATE DATABASE IF NOT EXISTS bookingdb_yt;
CREATE DATABASE IF NOT EXISTS categorydb_yt;
CREATE DATABASE IF NOT EXISTS salondb_yt;
CREATE DATABASE IF NOT EXISTS servicesdb_yt;
```

Tables are created by Hibernate on first start (`ddl-auto: update`).

## 3. RabbitMQ

```bash
docker run -d --name salon-rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management
```

Management UI: http://localhost:15672 (guest / guest). The queues `booking-queue` and
`notification-queue` are declared by the services on startup.

## 4. Keycloak setup

```bash
docker run -d --name salon-keycloak -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:26.0 start-dev
```

Then open http://localhost:8080, sign in to the admin console and, in the **master** realm:

1. **Clients → Create client**
   - Client ID: `salon-booking-client`
   - Client authentication: **On** (confidential client)
   - Authentication flows: enable **Standard flow** and **Direct access grants**
2. Open the client's **Credentials** tab and copy the **Client secret** → `KEYCLOAK_CLIENT_SECRET`.
3. Copy the client's internal id from the browser URL (`.../clients/<uuid>/settings`) →
   `KEYCLOAK_CLIENT_UUID`.
4. In the client's **Roles** tab, create the roles `CUSTOMER`, `SALON_OWNER` and `ADMIN`.
5. Use an admin user of the master realm for `KEYCLOAK_ADMIN_USERNAME` /
   `KEYCLOAK_ADMIN_PASSWORD` (user-service uses it to create accounts and assign roles).

## 5. Secrets

Each backend module has an `application-secrets.example.yml` in `src/main/resources`. Copy it to
`application-secrets.yml` (git-ignored) and fill in the values, or set the same names as
environment variables (environment variables win).

| Module | Keys |
|---|---|
| all modules with a database | `DB_PASSWORD` |
| user-service | `KEYCLOAK_CLIENT_SECRET`, `KEYCLOAK_CLIENT_UUID`, `KEYCLOAK_ADMIN_USERNAME`, `KEYCLOAK_ADMIN_PASSWORD` |
| payment-service | `RAZORPAY_API_KEY`, `RAZORPAY_API_SECRET`, `STRIPE_API_KEY` (optional) |

Razorpay test keys come from the Razorpay dashboard in **Test mode** (Settings → API keys).

## 6. Start the backend

### From IntelliJ IDEA

Open the `backend` folder (or the repository root). If a module shows red imports, right-click its `pom.xml` → **Add as Maven
Project**. Run each class below with the green ▶ next to `main`, **in this order**, waiting for
`Started ...Application` in the log before the next:

| # | Module | Main class | Port |
|---|---|---|---|
| 1 | eureka-server | `EurekaServerApplication` | 8070 |
| 2 | user-service | `UserServiceApplication` | 5001 |
| 3 | saloon-service | `SaloonServiceApplication` | 5002 |
| 4 | category-service | `CategoryServiceApplication` | 5003 |
| 5 | service-offering | `ServiceOfferingApplication` | 5004 |
| 6 | booking-service | `BookingServiceApplication` | 5005 |
| 7 | payment-service | `PaymentServiceApplication` | 5006 |
| 8 | notifications | `NotificationsApplication` | 5007 |
| 9 | review | `ReviewApplication` | 5008 |
| 10 | gateway-server | `GatewayServerApplication` | 5000 |

All main classes are in `src/main/java/com/prasanna/`. The **Services** tool window
(View → Tool Windows → Services) shows them all in one place.

### From the command line

```bash
cd backend/eureka-server && mvn spring-boot:run
# then, in separate terminals, the other modules in the same order
```

On Windows, `scripts/build-backend.ps1` builds every module into `target/*.jar` (it uses `mvn` from
PATH, or the path in `$env:MVN`, for example IntelliJ's bundled Maven); run one with
`java -jar backend/<module>/target/<module>-0.0.1-SNAPSHOT.jar`.

Check http://localhost:8070: all 9 applications should be listed.

## 7. Start the frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:3000. In VS Code you can also use **Explorer → NPM Scripts → ▶ dev**.
The port must stay 3000: the gateway's CORS rule and the payment redirect both use it.

## 8. Try it

1. Sign up as a **salon owner**, create a salon, then add categories and services.
2. Sign up as a **customer** in another browser profile, find the salon, pick services and a slot.
3. You are sent to a Razorpay test payment page. Pay with Razorpay's test details, or skip it;
   the booking then stays `PENDING` and the owner can confirm it.
4. Leave a review, and check bookings and stats on the owner dashboard.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Port already in use` | Another copy of that service is running; stop it first |
| A service is missing in Eureka | Wait 30 seconds, or check its log for a database or RabbitMQ connection error |
| `401 Unauthorized` from the gateway | The token expired, or Keycloak is not running on 8080; log in again |
| Signup fails with 500 | Check the Keycloak client secret, client UUID and admin user in user-service secrets |
| `Could not resolve placeholder 'DB_PASSWORD'` | `application-secrets.yml` is missing in that module, and the variable is not set |
| CORS error in the browser | The frontend must run on http://localhost:3000 |
| Docker Desktop crashes on start (Windows) | Quit it, rename `%LOCALAPPDATA%\Docker\run` and `%LOCALAPPDATA%\docker-secrets-engine`, then start it again |
