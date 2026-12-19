# The Salon Booking Platform: a beginner's guide to Java full-stack development

> **Who is this for?** A fresher who knows a little Java and wants to become a Java full-stack
> developer. You do not need to know Spring, microservices, React or Docker yet. Every word that
> might be new is explained the first time it appears, and there is a [glossary](#20-glossary)
> at the end.
>
> **What you will get:** a tour of a real, working project. You will see *what* each piece does,
> *why* it was chosen, *how* it was built step by step, and *how a click in the browser travels*
> through ten servers and back.

![Architecture of the salon booking platform](images/01-architecture.svg)

---

## Table of contents

1. [How to read this guide](#1-how-to-read-this-guide)
2. [What the application does](#2-what-the-application-does)
3. [The big picture in plain words](#3-the-big-picture-in-plain-words)
4. [Every technology, what it is and why it is here](#4-every-technology-what-it-is-and-why-it-is-here)
5. [Basics you need first (crash course)](#5-basics-you-need-first-crash-course)
6. [A tour of the project folders](#6-a-tour-of-the-project-folders)
7. [How the backend was built, step by step](#7-how-the-backend-was-built-step-by-step)
8. [Security: Keycloak, JWT and roles](#8-security-keycloak-jwt-and-roles)
9. [The booking logic: slots and overlaps](#9-the-booking-logic-slots-and-overlaps)
10. [Payments with Razorpay and Stripe](#10-payments-with-razorpay-and-stripe)
11. [Messaging with RabbitMQ](#11-messaging-with-rabbitmq)
12. [The database design](#12-the-database-design)
13. [How the frontend was built, step by step](#13-how-the-frontend-was-built-step-by-step)
14. [Following a request from click to database and back](#14-following-a-request-from-click-to-database-and-back)
15. [Configuration and secrets](#15-configuration-and-secrets)
16. [Docker and Docker Compose](#16-docker-and-docker-compose)
17. [Running the whole thing on your laptop](#17-running-the-whole-thing-on-your-laptop)
18. [Debugging: common errors and what they mean](#18-debugging-common-errors-and-what-they-mean)
19. [Things to improve (practice exercises)](#19-things-to-improve-practice-exercises)
20. [Glossary](#20-glossary)
21. [Interview questions this project prepares you for](#21-interview-questions-this-project-prepares-you-for)
22. [Your learning path](#22-your-learning-path)

---

## 1. How to read this guide

Do not try to read it in one sitting. A good order for a fresher is:

1. Read sections **2, 3 and 4** to understand *what* exists.
2. Read section **5** if words like "HTTP", "REST" or "port" feel shaky.
3. Open the code in IntelliJ next to section **7** and follow along file by file.
4. Read sections **8 to 12** one per day. Each one is a topic interviewers love.
5. Do section **13** with VS Code open on `frontend`.
6. Finish with **14** (the full journey) and try the **exercises in 19**.

Conventions used here:

| You see | It means |
|---|---|
| `BookingController.java` | A file or class name you can search for in the IDE (Ctrl+Shift+N in IntelliJ, Ctrl+P in VS Code) |
| `GET /api/salons` | An HTTP method and a URL path |
| `:5005` | A port number on your machine (`localhost:5005`) |
| 💡 | A tip or a "why" explanation |
| ⚠️ | Something that often goes wrong |
| 🧪 | Something to try yourself |

---

## 2. What the application does

Think of a website like a mix of "book a table" and "book a doctor" apps, but for salons.

There are two kinds of users:

**A customer can:**

1. Sign up and log in.
2. Browse salons, search by city or name, and filter by category (Hair, Nails, Spa…).
3. Open a salon and see its services, prices, durations and reviews.
4. Pick one or more services, pick a date, and pick a free time slot.
5. Pay online through a Razorpay payment page (test mode, no real money).
6. See their bookings, cancel one, read notifications, write a review.

**A salon owner can:**

1. Sign up as `SALON_OWNER` and log in.
2. Create their salon: name, address, city, phone, opening and closing time, images.
3. Create categories and services (price in rupees, duration in minutes).
4. See all bookings for their salon, filter them by status, confirm or cancel them.
5. See a dashboard with earnings and counts, and notifications when someone books.

💡 **Why a salon app is a great learning project:** it has users and roles, it has a calendar
problem (overlapping time slots), it handles money, and it needs to tell people when something
happens. Those four problems (auth, business rules, payments, notifications) appear in almost
every real company's software.

---

## 3. The big picture in plain words

Imagine a **shopping mall**.

- The **main entrance with a security guard** is the **API Gateway** (`gateway-server`, port 5000).
  Every visitor comes in through it. The guard checks your ID card (the JWT token) and tells you
  which shop to go to.
- The **ID card office** is **Keycloak** (port 8080). You show your username and password once and
  get a signed ID card. The guard knows how to check that the card is real without calling the
  office every time.
- The **mall directory board** is **Eureka** (port 8070). Every shop writes "I am BOOKING-SERVICE,
  I am at this address" on the board. The guard reads the board to know where to send you.
- The **shops** are the **microservices**: one for users, one for salons, one for categories, one
  for services, one for bookings, one for payments, one for notifications, one for reviews.
  Each shop keeps its **own cupboard** (its own MySQL database). No shop opens another shop's
  cupboard. If the booking shop needs to know a user's name, it **phones** the user shop
  (an OpenFeign call).
- The **internal post box** is **RabbitMQ**. When the payment shop finishes a payment, it drops two
  letters: one for the booking shop ("mark booking 42 as confirmed") and one for the notification
  shop ("tell the customer and the salon"). The payment shop does not wait for an answer.
- The **visitor** is the **React app** running in your browser on port 3000. It only ever talks to
  the main entrance.

Here is the same idea as a Mermaid diagram (GitHub draws it automatically):

```mermaid
flowchart LR
    B["Browser<br/>React :3000"] -->|"HTTP + JWT"| G["Gateway :5000"]
    G -.->|"check token"| K["Keycloak :8080"]
    G -->|"where is X?"| E["Eureka :8070"]
    G --> S1["user :5001"] & S2["saloon :5002"] & S3["category :5003"] & S4["service-offering :5004"]
    G --> S5["booking :5005"] & S6["payment :5006"] & S7["notifications :5007"] & S8["review :5008"]
    S5 -->|Feign| S6
    S6 -->|events| MQ[("RabbitMQ")]
    MQ --> S5 & S7
    S1 & S2 & S3 & S4 & S5 & S6 & S7 & S8 --> DB[("MySQL<br/>one database each")]
```

### The ports, all in one table

| Program | Port | Started from | Database |
|---|---|---|---|
| React app (`frontend`) | 3000 | VS Code terminal: `npm run dev` | - |
| Eureka (`eureka-server`) | 8070 | IntelliJ | - |
| Gateway (`gateway-server`) | 5000 | IntelliJ | - |
| `user-service` | 5001 | IntelliJ | `userdb_yt` |
| `saloon-service` | 5002 | IntelliJ | `salondb_yt` |
| `category-service` | 5003 | IntelliJ | `categorydb_yt` |
| `service-offering` | 5004 | IntelliJ | `servicesdb_yt` |
| `booking-service` | 5005 | IntelliJ | `bookingdb_yt` |
| `payment-service` | 5006 | IntelliJ | `paymentdb_yt` |
| `notifications` | 5007 | IntelliJ | `notificationdb_yt` |
| `review` | 5008 | IntelliJ | `reviewdb_yt` |
| Keycloak | 8080 | Docker | its own internal storage |
| RabbitMQ | 5672 (UI on 15672) | Docker | - |
| MySQL | 3306 | Windows service | all the databases above |

💡 **What is a port?** Your computer has one address (`localhost`, which means "this machine").
A port is like a flat number in a building: many programs live at the same address, and the
port says which one you want. Two programs cannot use the same port at the same time, which is
why you see "Port 5005 was already in use" if you start a service twice.

---

## 4. Every technology, what it is and why it is here

### 4.1 Backend (Java side)

| Technology | What it is, in one line | Why this project uses it | Where to look |
|---|---|---|---|
| **Java 17** | The programming language | Long-term-support version, used by most companies | every `.java` file |
| **Maven** | Build tool and dependency manager | Downloads libraries listed in `pom.xml`, compiles, runs tests, packages a `.jar` | `*/pom.xml`, `mvnw` |
| **Spring Boot 3.4** | Framework that makes a Java program into a web server with almost no setup | Embedded Tomcat server, auto-configuration, huge ecosystem | `*Application.java` |
| **Spring Web (MVC)** | Lets you write REST endpoints with annotations | `@RestController`, `@GetMapping`… turn methods into URLs | `controller/` folders |
| **Spring Data JPA** | Database access without writing SQL by hand | `findByCustomerId` becomes `select … where customer_id = ?` automatically | `repository/` folders |
| **Hibernate** | The JPA implementation underneath Spring Data | Maps Java objects to tables, creates tables (`ddl-auto: update`) | logs that start with `Hibernate:` |
| **MySQL 8 + Connector/J** | Relational database and its Java driver | Free, popular, easy to inspect with Workbench | `application.yml` → `datasource` |
| **Lombok** | Generates getters, setters and constructors at compile time | Saves hundreds of boring lines | `@Data`, `@RequiredArgsConstructor` |
| **Spring Cloud Netflix Eureka** | Service registry ("phone book") | Services find each other by name, not by hard-coded address | `backend/eureka-server/` |
| **Spring Cloud Gateway** | The single entry point / reverse proxy | One URL for the frontend, central security and CORS | `backend/gateway-server/` |
| **Spring Cloud OpenFeign** | Write an interface, get an HTTP client | Service-to-service calls look like normal Java method calls | `service/client/` folders |
| **Spring Security OAuth2 Resource Server** | Validates JWT tokens | The gateway rejects bad or missing tokens before any service is touched | `SecurityConfig.java` |
| **Spring AMQP** | Java library for RabbitMQ | `RabbitTemplate` to send, `@RabbitListener` to receive | `messaging/` folders |
| **RestTemplate** | Simple HTTP client from Spring | `user-service` uses it to call Keycloak's REST API | `KeycloakService.java` |
| **Razorpay Java SDK** | Razorpay's official library | Create payment links, fetch payment status | `PaymentServiceImpl.java` |
| **Stripe Java SDK** | Stripe's official library | Alternative payment method (Checkout session) | `PaymentServiceImpl.java` |
| **Jib** (Maven plugin) | Builds Docker images without a Dockerfile | `mvn compile jib:dockerBuild` packages a service as an image | `pom.xml` `<plugin>` |

### 4.2 Infrastructure

| Technology | What it is | Why here |
|---|---|---|
| **Keycloak 26** | An open-source login server (Identity and Access Management) | You do not write password hashing, login forms or token signing yourself. Industry standard OAuth2 / OpenID Connect |
| **RabbitMQ 3** | A message broker (post office for programs) | Lets payment tell booking and notifications "payment done" without waiting for them |
| **Docker** | Runs programs in isolated containers | Start Keycloak and RabbitMQ with one command, no installers |
| **Docker Compose** | Starts many containers from one YAML file | `docker-compose.yml` (at the project root) describes the whole system |

### 4.3 Frontend (browser side)

| Technology | What it is | Why here | Where to look |
|---|---|---|---|
| **Node.js + npm** | JavaScript runtime and package manager | Runs the dev server and installs libraries from `package.json` | `frontend/package.json` |
| **Vite** | Dev server and bundler | Starts in under a second, reloads the page when you save | `vite.config.ts` |
| **React 19** | Library for building UIs from components | The most used frontend library in job listings | `src/pages`, `src/components` |
| **TypeScript** | JavaScript with types | Catches "undefined is not a function" before you run the code | every `.ts` / `.tsx` |
| **React Router 7** | Maps URLs to pages | `/salons/3/book` shows the booking page | `src/router.tsx` |
| **MUI (Material UI)** | Ready-made React components (buttons, cards, tables, dialogs) | Professional look without writing much CSS | imports from `@mui/material` |
| **Axios** | HTTP client | Interceptors add the token and handle errors in one place | `src/api/client.ts` |
| **TanStack Query** | Server-state cache | Loading/error states, caching and refetching for every API call | `src/hooks/queries.ts` |
| **Zustand** | Tiny global state store | Holds the login session (token, role, user), saved in localStorage | `src/store/authStore.ts` |
| **React Hook Form + Zod** | Forms and validation | Fast forms, clear error messages, one schema per form | `LoginPage.tsx`, `OwnerServicesPage.tsx` |
| **Day.js** | Date and time helper | Building time slots, formatting dates | `src/utils/slots.ts` |
| **jwt-decode** | Reads the inside of a JWT | Finds the user's role from the token | `src/utils/jwt.ts` |
| **notistack** | Toast messages | "Booking created. Redirecting to payment…" | `main.tsx` |
| **oxlint** | Very fast linter | Finds mistakes and bad patterns | `npm run lint` |

### 4.4 Tools you use as a developer

| Tool | Used for |
|---|---|
| **IntelliJ IDEA** | Writing and running the 10 Spring Boot modules |
| **VS Code** | Writing and running the React app |
| **MySQL Workbench** (or any SQL client) | Looking inside the databases |
| **Postman** or **curl** | Calling the API by hand |
| **Browser DevTools** (F12) | Network tab to see every request; Application tab to see localStorage |
| **Git** | Version control |

---

## 5. Basics you need first (crash course)

Skip this section if you already know these words.

### 5.1 Client and server

A **server** is a program that waits for requests and answers them. A **client** is a program that
sends requests. Your browser is a client. `booking-service` is a server. But `booking-service` is
*also* a client when it calls `user-service`. "Client" and "server" are roles, not machines.

### 5.2 HTTP in 60 seconds

HTTP is the language browsers and servers speak. A request has:

```
POST /api/bookings?salonId=3&paymentMethod=RAZORPAY HTTP/1.1     ← method + path + query string
Host: localhost:5000                                             ← headers
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Content-Type: application/json

{ "startTime": "2026-12-20T10:00:00", "serviceIds": [4, 9] }     ← body (JSON)
```

And a response has a **status code**, headers and a body:

```
HTTP/1.1 200 OK
Content-Type: application/json

{ "payment_link_url": "https://rzp.io/i/abc123", ... }
```

Status codes you will see in this project:

| Code | Meaning | When you see it here |
|---|---|---|
| 200 OK | Success | Most responses |
| 201 Created | Something was created | `POST /api/users` |
| 401 Unauthorized | "Who are you?" No token or a bad/expired token | Gateway rejects the request |
| 403 Forbidden | "I know you, but you may not do this" | A customer calls a `salon-owner` URL |
| 404 Not Found | No such URL or record | Owner has no salon yet |
| 500 Internal Server Error | The server threw an exception | A bug, or another service is down |
| 503 Service Unavailable | Gateway could not find the service in Eureka | Service not started or not registered yet |

### 5.3 REST

REST is a style of designing URLs: **nouns in the path, verbs in the HTTP method**.

| Action | Method + path |
|---|---|
| List salons | `GET /api/salons` |
| Get one salon | `GET /api/salons/3` |
| Create a salon | `POST /api/salons` (body = the salon) |
| Update a salon | `PUT /api/salons/3` |
| Delete a review | `DELETE /api/reviews/12` |

### 5.4 JSON

JSON is the text format for data. A Java object like `new SalonDTO(3, "Glow", "Pune")` travels as
`{"id":3,"name":"Glow","city":"Pune"}`. Spring converts Java ↔ JSON for you using a library called
**Jackson**.

### 5.5 Monolith vs microservices

A **monolith** is one big application: one codebase, one database, one process. It is simpler
and perfectly fine for many products.

**Microservices** split the application into small services, each with its own database, that
talk over the network.

| | Monolith | Microservices (this project) |
|---|---|---|
| Start-up | One `main()` | 10 `main()`s + Keycloak + RabbitMQ |
| Database | One, with JOINs everywhere | One per service, no cross-service JOINs |
| Deploy | Everything at once | Each service on its own |
| Failure | One bug can crash everything | One service down, the rest keep running |
| Learning curve | Low | High (this guide exists for that reason) |

💡 **Why does this project use microservices?** Mostly to *learn* them, because many Java job
descriptions ask for Spring Cloud, Eureka, Gateway, Feign and messaging. In a real start-up you
might begin with a monolith and split later.

### 5.6 Annotations

An annotation is a label starting with `@` that you put on a class, method or field. It does
nothing by itself; a framework (Spring, JPA, Lombok) reads it and acts. Example: `@GetMapping("/api/salons")`
tells Spring "when a GET request for `/api/salons` arrives, call this method." A full cheat sheet
is in [section 7.12](#712-annotation-cheat-sheet).

### 5.7 Dependency Injection (DI) in one example

Instead of writing `new BookingRepository()` yourself, you ask Spring for it:

```java
@Service
@RequiredArgsConstructor            // Lombok writes a constructor for all final fields
public class PaymentServiceImpl implements PaymentService {
    private final PaymentOrderRepository paymentOrderRepository;   // Spring passes this in
    private final BookingEventProducer bookingEventProducer;       // and this
}
```

When the application starts, Spring creates one object ("bean") of each `@Service`,
`@Repository`, `@Component`, `@RestController` and `@Configuration` class, and plugs them into
each other's constructors. That is **Dependency Injection**. It makes code easy to test (you can
pass a fake repository) and keeps classes small.

---

## 6. A tour of the project folders

```
salon-booking-fullstack/          ← the Git repository
├── backend/                      ← open this folder in IntelliJ
│   ├── eureka-server/            ← service registry (8070)
│   ├── gateway-server/           ← API gateway (5000)
│   ├── user-service/             ← signup, login, profiles (5001)
│   ├── saloon-service/           ← salons (5002)
│   ├── category-service/         ← categories per salon (5003)
│   ├── service-offering/         ← services per salon (5004)
│   ├── booking-service/          ← bookings and slots (5005)
│   ├── payment-service/          ← payment links and events (5006)
│   ├── notifications/            ← notifications (5007)
│   └── review/                   ← reviews and ratings (5008)
├── frontend/                     ← React app (3000) (open this folder in VS Code)
├── docker-compose.yml            ← containers for the whole system
├── .env.example                  ← copy to .env for docker-compose
├── scripts/                      ← build-backend.ps1 (builds every jar)
├── docs/                         ← ARCHITECTURE.md, API.md, LOCAL-SETUP.md, this guide
└── README.md                     ← project front page
```

Every Spring Boot module looks the same inside. Learn one and you know all ten:

```
booking-service/
├── pom.xml                                  ← dependencies (Spring Web, JPA, MySQL, Feign, AMQP, Lombok…)
├── mvnw, mvnw.cmd, .mvn/                    ← Maven wrapper: run Maven without installing it
└── src/
    ├── main/
    │   ├── java/com/prasanna/
    │   │   ├── BookingServiceApplication.java    ← main(): starts the server
    │   │   ├── controller/                       ← HTTP endpoints
    │   │   ├── service/                          ← business logic (interface)
    │   │   │   ├── impl/                         ← business logic (implementation)
    │   │   │   └── client/                       ← Feign clients to other services
    │   │   ├── repository/                       ← database access
    │   │   ├── modal/                            ← @Entity classes (tables)  (spelled "modal" in this project)
    │   │   ├── dto/ or payload/                  ← objects sent over HTTP
    │   │   ├── mapper/                           ← Entity ↔ DTO converters
    │   │   ├── domain/                           ← enums (BookingStatus, PaymentMethod)
    │   │   ├── configuration/                    ← @Configuration beans (RabbitMQ)
    │   │   └── messaging/                        ← RabbitMQ producers / consumers
    │   └── resources/
    │       ├── application.yml                   ← port, name, database, Eureka
    │       ├── application-secrets.example.yml   ← template for secrets (committed)
    │       └── application-secrets.yml           ← your real secrets (git-ignored, never committed)
    └── test/java/…                               ← tests
```

![Layers inside one microservice](images/03-service-layers.svg)

💡 **Why split into controller / service / repository?** Each layer has one job. The controller
only knows HTTP. The service only knows business rules. The repository only knows the database.
If tomorrow you switch from MySQL to PostgreSQL, only configuration changes. If you add a mobile
app, the service layer is reused as-is. This is called **separation of concerns** and it is the
first thing reviewers look for in a fresher's code.

---

## 7. How the backend was built, step by step

This is the order in which you would build this project from an empty folder. Follow it and you
can rebuild the whole backend yourself.

### 7.1 Step 0: install the tools

| Install | Check with |
|---|---|
| JDK 17 or newer | `java -version` |
| IntelliJ IDEA (Community is enough) | - |
| MySQL 8 | `mysql -u root -p` |
| Docker Desktop | `docker --version` |
| Node.js 20+ | `node -v` and `npm -v` |
| Git | `git --version` |

### 7.2 Step 1: create the first service with Spring Initializr

Go to [start.spring.io](https://start.spring.io) (or *File → New → Project → Spring Boot* in IntelliJ Ultimate):

| Field | Value used in this project |
|---|---|
| Project | Maven |
| Language | Java |
| Spring Boot | 3.4.x |
| Group | `com.prasanna` |
| Artifact | `saloon-service` |
| Java | 17 |
| Dependencies | Spring Web, Spring Data JPA, MySQL Driver, Lombok, Spring Boot DevTools, Eureka Discovery Client, OpenFeign |

Click *Generate*, unzip into the `backend` folder, open in IntelliJ. You get:

```java
// backend/saloon-service/src/main/java/com/prasanna/SaloonServiceApplication.java
@SpringBootApplication          // = @Configuration + @EnableAutoConfiguration + @ComponentScan
@EnableFeignClients             // look for @FeignClient interfaces in this package
public class SaloonServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(SaloonServiceApplication.class, args);   // starts Tomcat on server.port
    }
}
```

💡 `@ComponentScan` scans `com.prasanna` and every sub-package. That is why every class lives
under `com.prasanna.*`. A class in another package would be invisible to Spring.

### 7.3 Step 2: the entity (one class = one table)

```java
// backend/saloon-service/.../modal/Salon.java
@Entity                       // JPA: this class is a table
@Data                         // Lombok: getters, setters, toString, equals, hashCode
public class Salon {

    @Id                                               // primary key
    @GeneratedValue(strategy = GenerationType.AUTO)   // database/Hibernate picks the next id
    private Long id;

    @Column(nullable = false)                         // NOT NULL column
    private String name;

    @ElementCollection                                // a List<String> needs its own side table
    private List<String> images;

    @Column(nullable = false) private String address;
    @Column(nullable = false) private String phoneNumber;
    @Column(nullable = false) private String email;
    @Column(nullable = false) private String city;
    @Column(nullable = false) private Long ownerId;     // id of a user in ANOTHER service's DB
    @Column(nullable = false) private LocalTime openTime;
    @Column(nullable = false) private LocalTime closeTime;
}
```

When the service starts, Hibernate sees `@Entity` and runs something like:

```sql
create table salon (
  id bigint not null, name varchar(255) not null, address varchar(255) not null,
  phone_number varchar(255) not null, email varchar(255) not null, city varchar(255) not null,
  owner_id bigint not null, open_time time(6) not null, close_time time(6) not null,
  primary key (id)
);
create table salon_images (salon_id bigint not null, images varchar(255));
```

⚠️ Notice `ownerId` is a plain `Long`, not `@ManyToOne User owner`. The `User` table lives in a
different database owned by `user-service`, so JPA cannot join to it. Storing only the id is the
normal pattern in microservices.

### 7.4 Step 3: the repository (database access for free)

```java
// backend/saloon-service/.../repository/SalonRepository.java
public interface SalonRepository extends JpaRepository<Salon, Long> {   // <Entity, type of id>

    Optional<Salon> findByOwnerId(Long id);       // Spring reads the method NAME and writes the SQL

    @Query("select s from Salon s where " +       // JPQL: like SQL but uses class/field names
           "(lower(s.city)    like lower(concat('%', :keyword, '%')) OR " +
           " lower(s.name)    like lower(concat('%', :keyword, '%')) OR " +
           " lower(s.address) like lower(concat('%', :keyword, '%')))")
    List<Salon> searchSalons(@Param("keyword") String keyword);
}
```

You never write a class that implements this interface. Spring creates one at start-up. You also
get `save()`, `findById()`, `findAll()`, `deleteById()`, `count()` and more from `JpaRepository`.

| Method name | SQL Spring generates |
|---|---|
| `findByOwnerId(5)` | `select * from salon where owner_id = 5` |
| `findByCustomerId(7)` (booking) | `select * from booking where customer_id = 7` |
| `findBySalonId(3)` | `select * from booking where salon_id = 3` |
| `findByPaymentLinkId("plink_x")` | `select * from payment_order where payment_link_id = 'plink_x'` |

### 7.5 Step 4: the service (business rules)

An interface says *what* the service can do, an `impl` class says *how*:

```java
// backend/saloon-service/.../service/impl/SalonServiceImpl.java
@Service
@RequiredArgsConstructor
public class SalonServiceImpl implements SalonService {

    private final SalonRepository salonRepository;   // injected by Spring

    @Override
    public Salon createSalon(SalonDTO req, UserDTO user) {
        Salon salon = new Salon();
        salon.setName(req.getName());
        // ... copy the other fields ...
        salon.setOwnerId(user.getId());              // the logged-in user becomes the owner
        return salonRepository.save(salon);          // INSERT, returns the row with its new id
    }

    @Override
    public Salon getSalonByOwnerId(Long ownerId) throws Exception {
        return salonRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new SalonNotFoundException("No salon found for owner " + ownerId));
    }
}
```

💡 **Why an interface?** It lets you swap the implementation (for example a fake one in tests)
without changing the code that uses it. It is also what Spring uses to build proxies for things
like `@Transactional`.

### 7.6 Step 5: the controller (HTTP endpoints)

```java
// backend/saloon-service/.../controller/SalonController.java
@RestController                       // every method returns data (JSON), not an HTML page
@RequestMapping("/api/salons")        // prefix for every URL in this class
@RequiredArgsConstructor
public class SalonController {

    private final SalonService salonService;
    private final UserFeignClient userFeignClient;      // to ask user-service "who is this?"

    @PostMapping                                          // POST /api/salons
    public ResponseEntity<SalonDTO> createSalon(
            @RequestBody SalonDTO salonDTO,               // JSON body → Java object
            @RequestHeader("Authorization") String jwt    // the "Bearer …" header
    ) throws Exception {
        UserDTO user = userFeignClient.getUserProfile(jwt).getBody();
        Salon salon = salonService.createSalon(salonDTO, user);
        return ResponseEntity.ok(SaloonMapper.mapToDTO(salon));   // 200 + JSON
    }

    @GetMapping("{salonId}")                              // GET /api/salons/3
    public ResponseEntity<SalonDTO> getSalonsById(@PathVariable Long salonId) throws Exception {
        return ResponseEntity.ok(SaloonMapper.mapToDTO(salonService.getSalonById(salonId)));
    }

    @GetMapping("/search")                                // GET /api/salons/search?city=pune
    public ResponseEntity<List<SalonDTO>> searchSalons(@RequestParam("city") String city) { … }
}
```

How Spring reads the parts of a request:

| Annotation | Reads from | Example |
|---|---|---|
| `@PathVariable` | the path | `/api/salons/{salonId}` → `salonId = 3` |
| `@RequestParam` | the query string | `?city=pune` → `city = "pune"` |
| `@RequestBody` | the JSON body | `{ "name": "Glow" }` → `SalonDTO` |
| `@RequestHeader` | a header | `Authorization: Bearer …` → `jwt` |

### 7.7 Step 6: DTOs and mappers

A **DTO** (Data Transfer Object) is a plain class for sending data over HTTP. Why not send the
entity directly?

1. The entity may contain things you do not want to expose (for example `User.password`).
2. Other services have their own copy of the DTO (`backend/booking-service/dto/SalonDTO.java`), so they do
   not depend on `saloon-service`'s entity classes.
3. You can change the table without breaking the API.

```java
// backend/booking-service/.../mapper/BookingMapper.java
public class BookingMapper {
    public static BookingDTO toDto(Booking booking) {
        BookingDTO dto = new BookingDTO();
        dto.setId(booking.getId());
        dto.setCustomerId(booking.getCustomerId());
        dto.setStatus(booking.getStatus());
        dto.setStartTime(booking.getStartTime());
        dto.setEndTime(booking.getEndTime());
        dto.setSalonId(booking.getSalonId());
        dto.setServiceIds(booking.getServiceIds());
        dto.setTotalPrice(booking.getTotalPrice());
        return dto;
    }
}
```

🧪 Notice that `UserDTO` exists in almost every service. Each service keeps only the fields it
needs. This duplication is normal in microservices.

### 7.8 Step 7: `application.yml` and the database

```yaml
# backend/user-service/src/main/resources/application.yml
server:
  port: 5001                                   # each service gets its own port

spring:
  config:
    import: optional:classpath:application-secrets.yml   # load secrets file if it exists
  application:
    name: user-service                         # the name used in Eureka (shown as USER-SERVICE)
  jpa:
    hibernate:
      ddl-auto: update                         # create/alter tables from @Entity classes
    show-sql: true                             # print SQL in the console (great for learning)
  datasource:
    url: jdbc:mysql://localhost:3306/userdb_yt?createDatabaseIfNotExist=true
    username: ${DB_USERNAME:root}              # env var, default "root"
    password: ${DB_PASSWORD}                   # env var or secrets file, never hard-coded
    driver-class-name: com.mysql.cj.jdbc.Driver

eureka:
  instance:
    prefer-ip-address: true                    # register with IP instead of hostname
  client:
    register-with-eureka: true                 # "put me in the phone book"
    fetch-registry: true                       # "give me a copy of the phone book"
    service-url:
      defaultZone: http://localhost:8070/eureka/
```

| `ddl-auto` value | What Hibernate does | Use it for |
|---|---|---|
| `none` | nothing | production with a migration tool (Flyway/Liquibase) |
| `validate` | checks tables match entities, fails if not | production |
| `update` | adds missing tables/columns, never deletes | learning, development (this project) |
| `create` | drops and recreates on every start | throw-away tests |
| `create-drop` | like `create`, drops on shutdown | unit tests |

`${DB_PASSWORD}` means "read the value from an environment variable called `DB_PASSWORD`, or from
any other property source such as `application-secrets.yml`". `${DB_USERNAME:root}` means "…and
use `root` if it is not set".

### 7.9 Step 8: Eureka, the phone book

**Problem:** `booking-service` needs to call `user-service`. You could hard-code
`http://localhost:5001`, but in real life services move, restart on new machines and run as
several copies.

**Solution:** a registry. Create a new Spring Boot project with only the *Eureka Server*
dependency:

```java
@SpringBootApplication
@EnableEurekaServer                  // this app IS the registry
public class EurekaServerApplication { … }
```

```yaml
# backend/eureka-server/src/main/resources/application.yml
server:
  port: 8070
spring:
  application:
    name: eureka-server
eureka:
  instance:
    hostname: localhost
  client:
    register-with-eureka: false      # the registry does not register with itself
    fetch-registry: false
    service-url:
      defaultZone: "http://${eureka.instance.hostname}:${server.port}/eureka/"
```

Every other service has the *Eureka Discovery Client* dependency and the `eureka:` block shown in
7.8. On start-up each one sends "I am USER-SERVICE at 192.168.1.5:5001" and then a heartbeat every
30 seconds. Open <http://localhost:8070> to see the list.

🧪 Stop `review` in IntelliJ and refresh the Eureka page after about a minute and a half. It
disappears. Start it again and it comes back.

### 7.10 Step 9: OpenFeign, calling another service like a method

```java
// backend/booking-service/.../service/client/UserFeignClient.java
@FeignClient("USER-SERVICE")                          // name in Eureka, not a URL!
public interface UserFeignClient {

    @GetMapping("/api/users/{id}")
    ResponseEntity<UserDTO> getUserById(@PathVariable Long id) throws Exception;

    @GetMapping("/api/users/profile")
    ResponseEntity<UserDTO> getUserProfile(@RequestHeader("Authorization") String jwt) throws Exception;
}
```

Use it:

```java
UserDTO user = userFeignClient.getUserProfile(jwt).getBody();
```

What happens behind that one line:

1. Feign asks Eureka (through Spring Cloud LoadBalancer) "where is USER-SERVICE?"
2. It gets a list of addresses and picks one (round-robin if there are several copies).
3. It builds `GET http://192.168.1.5:5001/api/users/profile` with the `Authorization` header.
4. It sends it, waits, and converts the JSON response into a `UserDTO`.

Remember `@EnableFeignClients` on the main class, or the interface is never turned into a bean.

💡 **Why pass the JWT along?** `user-service` finds out *who* the user is by reading the token.
Forwarding the same token means every service acts on behalf of the same logged-in person.

### 7.11 Step 10: the API Gateway

**Problem:** the React app would otherwise need to know eight ports, handle CORS eight times and
check tokens eight times.

**Solution:** one front door. `gateway-server` has the dependencies *Gateway*, *Eureka Discovery
Client* and *OAuth2 Resource Server*.

```yaml
# backend/gateway-server/src/main/resources/application.yml (shortened)
server:
  port: 5000
spring:
  application:
    name: gateway-server
  cloud:
    gateway:
      routes:
        - id: USER-SERVICE
          uri: lb://USER-SERVICE                # lb = load-balanced, look up the name in Eureka
          predicates:
            - Path=/auth/**,/api/users/**,/users/**,/api/admin/users/**
        - id: BOOKING-SERVICE
          uri: lb://BOOKING-SERVICE
          predicates:
            - Path=/api/bookings/**
        # … one route per service …
  security:
    oauth2:
      resourceserver:
        jwt:
          jwk-set-uri: "http://localhost:8080/realms/master/protocol/openid-connect/certs"
```

A **route** says: *if the path matches this pattern, forward the request to that service*. The
path is not changed, so `GET /api/bookings/customer` on port 5000 becomes
`GET /api/bookings/customer` on port 5005.

| Path pattern | Goes to |
|---|---|
| `/auth/**`, `/api/users/**` | `USER-SERVICE` |
| `/api/salons/**` | `SALOON-SERVICE` |
| `/api/categories/**` | `CATEGORY-SERVICE` |
| `/api/service-offering/**` | `SERVICE-OFFERING` |
| `/api/bookings/**` | `BOOKING-SERVICE` |
| `/api/payments/**` | `PAYMENT-SERVICE` |
| `/api/notifications/**` | `NOTIFICATIONS-SERVICE` |
| `/api/reviews/**` | `REVIEWS-SERVICE` |

⚠️ The route's `uri` must match the `spring.application.name` of the service, in capitals. For
example `review` is named `reviews-service`, so the route is `lb://REVIEWS-SERVICE`.

💡 Spring Cloud Gateway is built on **Spring WebFlux** (reactive, non-blocking), not on classic
Spring MVC. That is why its security config uses `ServerHttpSecurity` and `SecurityWebFilterChain`
instead of `HttpSecurity` and `SecurityFilterChain`.

### 7.12 Annotation cheat sheet

| Annotation | From | Meaning |
|---|---|---|
| `@SpringBootApplication` | Spring Boot | Main class: config + auto-config + component scan |
| `@EnableEurekaServer` | Spring Cloud | This app is the Eureka registry |
| `@EnableFeignClients` | Spring Cloud | Create beans for `@FeignClient` interfaces |
| `@FeignClient("NAME")` | Spring Cloud | HTTP client for the service called NAME in Eureka |
| `@RestController` | Spring Web | Class with HTTP endpoints returning JSON |
| `@RequestMapping("/x")` | Spring Web | URL prefix for a class |
| `@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`, `@DeleteMapping` | Spring Web | Method handles that HTTP verb |
| `@PathVariable`, `@RequestParam`, `@RequestBody`, `@RequestHeader` | Spring Web | Read parts of the request |
| `@ControllerAdvice` + `@ExceptionHandler` | Spring Web | Turn exceptions into HTTP responses in one place |
| `@Service`, `@Component`, `@Repository` | Spring | "Create one bean of this class" |
| `@Configuration` + `@Bean` | Spring | "Run this method and keep the returned object as a bean" |
| `@Value("${key}")` | Spring | Inject one property value |
| `@Autowired` | Spring | Inject a bean into a field (constructor injection is preferred) |
| `@Entity`, `@Id`, `@GeneratedValue`, `@Column` | JPA | Table, primary key, auto id, column options |
| `@ElementCollection` | JPA | A collection of simple values stored in a side table |
| `@Query` | Spring Data | Write your own JPQL query |
| `@CreationTimestamp`, `@UpdateTimestamp` | Hibernate | Fill date columns automatically |
| `@NotBlank`, `@Email`, `@Valid` | Jakarta Validation | Validate input |
| `@RabbitListener(queues = "x")` | Spring AMQP | Call this method for every message in queue x |
| `@Data` | Lombok | Getters, setters, `toString`, `equals`, `hashCode` |
| `@Getter`, `@Setter` | Lombok | Only getters / setters |
| `@NoArgsConstructor`, `@AllArgsConstructor` | Lombok | Constructors |
| `@RequiredArgsConstructor` | Lombok | Constructor for all `final` fields (used for DI) |

### 7.13 Error handling

`user-service` has one place that catches every exception:

```java
@ControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ExceptionResponse> ExceptionHandler(Exception ex, WebRequest req) {
        ExceptionResponse response = new ExceptionResponse(
                ex.getMessage(), req.getDescription(false), LocalDateTime.now());
        return ResponseEntity.ok(response);       // ⚠️ answers with 200 OK, see note below
    }
}
```

⚠️ It returns **200 OK** even for errors, with a body like
`{ "message": "...", "error": "uri=/auth/login", "timestamp": "..." }`. The frontend works around
this in `src/api/client.ts` (`isExceptionBody`). A better version would return
`ResponseEntity.status(HttpStatus.BAD_REQUEST)`. This is one of the
[practice exercises](#19-things-to-improve-practice-exercises).

---

## 8. Security: Keycloak, JWT and roles

### 8.1 The words

| Word | Simple meaning |
|---|---|
| **Authentication** | *Who are you?* (login) |
| **Authorization** | *What may you do?* (roles) |
| **OAuth2** | A standard for getting access tokens |
| **OpenID Connect (OIDC)** | OAuth2 plus a standard way to know who the user is |
| **Keycloak** | A ready-made server that does all of the above |
| **Realm** | A separate space of users in Keycloak. This project uses `master` for development |
| **Client** | An application registered in Keycloak. Here: `salon-booking-client` (confidential, has a secret) |
| **Client role** | A role defined on a client: `CUSTOMER`, `SALON_OWNER`, `ADMIN` |
| **Access token (JWT)** | A short-lived signed string that proves who you are |
| **Refresh token** | A longer-lived token used to get a new access token |
| **JWKS** | Keycloak's public keys, used to verify token signatures |

### 8.2 What is inside a JWT?

A JWT is three Base64 parts joined by dots: `header.payload.signature`. Paste one into
[jwt.io](https://jwt.io) (only test tokens!) and the payload looks roughly like:

```json
{
  "exp": 1766157600,
  "iss": "http://localhost:8080/realms/master",
  "preferred_username": "asha",
  "email": "asha@example.com",
  "resource_access": {
    "salon-booking-client": { "roles": ["CUSTOMER"] }
  }
}
```

The **signature** is made with Keycloak's private key. Anyone with the public key (the gateway)
can check that nobody changed the payload. Nobody can make a valid token without the private key.

⚠️ The payload is only *encoded*, not *encrypted*. Never put secrets in a JWT.

### 8.3 Signup, step by step (`user-service`)

![Login and signup flow](images/04-login-flow.svg)

`AuthServiceImpl.signup()` and `KeycloakService.createUser()` do this:

1. Get an **admin token**: `POST http://localhost:8080/realms/master/protocol/openid-connect/token`
   with the admin username/password (from secrets) and `grant_type=password`.
2. Create the user: `POST /admin/realms/master/users` with username, email, first name and a
   password credential.
3. Look the new user up: `GET /admin/realms/master/users?username=…` to get its Keycloak id.
4. Read the role: `GET /admin/realms/master/clients/{client-uuid}/roles/CUSTOMER`.
5. Give the role: `POST /admin/realms/master/users/{id}/role-mappings/clients/{client-uuid}`.
6. Save a `User` row in `userdb_yt` (full name, email, username, role).
7. Log the new user in (password grant) and return `{ jwt, refreshToken, role }`.

💡 **Why keep users in both Keycloak and MySQL?** Keycloak owns passwords and tokens. The app's
own table holds the business data (a numeric `id` that other services store as `customerId`,
`ownerId`, `userId`, plus phone and role).

### 8.4 Login

`POST /auth/login { email, password }` → `user-service` → Keycloak token endpoint with
`client_id=salon-booking-client`, `client_secret=…`, `grant_type=password`, `username=<email>`,
`password=…`. Keycloak checks the password and returns an `access_token` and a `refresh_token`,
which `user-service` returns as `{ jwt, refreshToken }`.

```mermaid
sequenceDiagram
    autonumber
    participant UI as React
    participant GW as Gateway :5000
    participant US as user-service :5001
    participant KC as Keycloak :8080
    UI->>GW: POST /auth/login {email, password}
    Note over GW: /auth/** is permitAll, no token needed
    GW->>US: forward
    US->>KC: POST /realms/master/protocol/openid-connect/token (password grant)
    KC-->>US: access_token, refresh_token
    US-->>UI: { jwt, refreshToken, message }
    UI->>UI: save in Zustand (localStorage "salon-auth")
    UI->>GW: GET /api/users/profile (Bearer jwt)
    GW->>US: forward (token valid)
    US->>KC: GET /userinfo (same token)
    KC-->>US: { email, ... }
    US-->>UI: User row found by email (id, fullName, role)
```

### 8.5 How the gateway checks every request

```java
// backend/gateway-server/.../config/SecurityConfig.java (simplified)
@Bean
public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
    http.authorizeExchange(ex -> ex
            .pathMatchers("/auth/**").permitAll()                         // login/signup are public
            .pathMatchers("/api/categories/salon-owner/**",
                          "/api/notifications/salon-owner/**",
                          "/api/service-offering/salon-owner/**")
                .hasAnyRole("SALON_OWNER")                                // owners only
            .pathMatchers("/api/salons/**", "/api/bookings/**", "/api/payments/**", /* … */)
                .hasAnyRole("CUSTOMER", "SALON_OWNER", "ADMIN"))           // any logged-in user
        .oauth2ResourceServer(rs -> rs.jwt(jwt ->
                jwt.jwtAuthenticationConverter(grantAuthoritiesExtractor())));   // read roles our way
    http.csrf(ServerHttpSecurity.CsrfSpec::disable)                        // no cookies, so no CSRF
        .cors(cors -> cors.configurationSource(corsConfigurationSource())); // allow localhost:3000
    return http.build();
}
```

For each request the gateway:

1. Answers CORS pre-flight (`OPTIONS`) requests from `http://localhost:3000`.
2. Lets `/auth/**` through without a token.
3. For everything else, reads `Authorization: Bearer …`, downloads Keycloak's public keys once
   (and caches them), checks the signature and the expiry date.
4. Turns the roles inside the token into Spring authorities with `KeycloakConverter`:
   `resource_access.salon-booking-client.roles = ["CUSTOMER"]` becomes `ROLE_CUSTOMER`.
5. Compares with the rule for that path. `hasAnyRole("SALON_OWNER")` checks for `ROLE_SALON_OWNER`.
6. If all is fine, forwards the request (with the same header) to the service.

```java
// backend/gateway-server/.../config/KeycloakConverter.java (core idea)
Map<String, Object> resourceAccess = jwt.getClaimAsMap("resource_access");
resourceAccess.forEach((client, details) -> {
    List<String> roles = (List<String>) ((Map<String, Object>) details).get("roles");
    roles.forEach(role -> authorities.add(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase())));
});
```

### 8.6 CORS in one paragraph

Browsers block JavaScript on `http://localhost:3000` from reading responses from
`http://localhost:5000` (a different port is a different "origin") unless the server says it is
allowed. The gateway's `corsConfigurationSource()` says: origins `localhost:3000` and
`localhost:5170` may call me with these methods and any headers. That is CORS (Cross-Origin
Resource Sharing). Postman and curl do not care about CORS; only browsers do.

⚠️ If you run the frontend on another port, add it there or you will see
*"blocked by CORS policy"* in the browser console.

### 8.7 How a service knows who the user is

Services do not decode the JWT themselves. They forward it to `user-service`:

```
booking-service ──Feign──► GET /api/users/profile (Authorization: Bearer …)
user-service    ──REST───► GET http://localhost:8080/realms/master/protocol/openid-connect/userinfo
Keycloak        ─────────► { "email": "asha@example.com", ... }
user-service    ─────────► userRepository.findByEmail(email) → User { id: 7, ... }
```

That is why almost every service has a `UserFeignClient`.

### 8.8 Roles in the frontend

The frontend also reads the role (to show the right menu), but this is only for convenience. The
real protection is on the gateway.

```ts
// frontend/src/components/guards/Guards.tsx
export function RequireRole({ roles }: { roles: UserRole[] }) {
  const role = useAuthStore((s) => s.role)
  if (!role || !roles.includes(role)) return <Navigate to={homeFor(role)} replace />
  return <Outlet />                       // render the child route
}
```

💡 **Golden rule:** never trust the frontend for security. Anyone can open DevTools and change
JavaScript. Always enforce rules on the server.

---

## 9. The booking logic: slots and overlaps

This is the most "algorithmic" part of the project and a favourite interview discussion.

### 9.1 The rule

A new booking from `start` to `end` clashes with an existing booking from `s` to `e` when:

```
start < e   AND   end > s
```

Draw it on a timeline:

```
existing:          s|=========|e
new A:   |=====|                                   no clash (ends before s)
new B:        |=======|                            clash (start < e and end > s)
new C:              |===|                          clash (inside)
new D:                      |=======|              clash
new E:                            |=====|          no clash (starts at or after e)
```

### 9.2 The backend code

```java
// backend/booking-service/.../service/impl/BookingServiceImpl.java (slightly shortened)
public Booking createBooking(BookingRequest booking, UserDTO user, SalonDTO salon,
                             Set<ServiceDTO> serviceDTOSet) throws Exception {

    int totalDuration = serviceDTOSet.stream().mapToInt(ServiceDTO::getDuration).sum(); // e.g. 30 + 45
    LocalDateTime bookingStartTime = booking.getStartTime();
    LocalDateTime bookingEndTime   = bookingStartTime.plusMinutes(totalDuration);

    isTimeSlotAvailable(salon, bookingStartTime, bookingEndTime);   // throws if not free

    int totalPrice = serviceDTOSet.stream().mapToInt(ServiceDTO::getPrice).sum();

    Booking newBooking = new Booking();
    newBooking.setCustomerId(user.getId());
    newBooking.setSalonId(salon.getId());
    newBooking.setServiceIds(serviceDTOSet.stream().map(ServiceDTO::getId).collect(Collectors.toSet()));
    newBooking.setStatus(BookingStatus.PENDING);
    newBooking.setStartTime(bookingStartTime);
    newBooking.setEndTime(bookingEndTime);
    newBooking.setTotalPrice(totalPrice);
    return bookingRepository.save(newBooking);
}

public Boolean isTimeSlotAvailable(SalonDTO salon, LocalDateTime start, LocalDateTime end) throws Exception {
    LocalDateTime open  = salon.getOpenTime().atDate(start.toLocalDate());   // 09:00 on that day
    LocalDateTime close = salon.getCloseTime().atDate(start.toLocalDate());  // 21:00 on that day

    if (start.isBefore(open) || end.isAfter(close))
        throw new Exception("Booking time must be within salon's working hours");

    for (Booking b : getBookingsBySalon(salon.getId())) {
        if (start.isBefore(b.getEndTime()) && end.isAfter(b.getStartTime()))
            throw new Exception("slot not avalilable, choose different time.");
    }
    return true;
}
```

Notice the **Java Streams** (`stream().mapToInt(...).sum()`) and **java.time**
(`LocalDateTime`, `LocalTime.atDate`, `plusMinutes`, `isBefore`). Both are core Java topics you
should be comfortable with.

### 9.3 The frontend mirror

To avoid letting users click a slot that will fail, the frontend runs the same rule while
drawing the slot buttons:

```ts
// frontend/src/utils/slots.ts (core loop)
for (let start = open; start.add(dur, 'minute') <= close; start = start.add(15, 'minute')) {
  const end = start.add(dur, 'minute')
  const overlaps = taken.some((t) => start.isBefore(t.e) && end.isAfter(t.s))
  out.push({ start, end, available: !overlaps && start.isAfter(now) })
}
```

It generates a candidate every 15 minutes between opening and closing time, and greys out a slot
when it overlaps a booked slot, is in the past, or would end after closing.

💡 **Validate twice.** The frontend check is for a nice experience. The backend check is the one
that matters, because two customers could click the same slot at the same moment.

🧪 **Think about it:** two requests for the same slot arrive at the same millisecond. Both read the
existing bookings, both see "free", both save. How would you prevent that? (Hints: a database
unique constraint, `@Transactional` with a lock, or optimistic locking with `@Version`.)

### 9.4 Booking statuses

![Booking status life cycle](images/08-booking-status.svg)

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /api/bookings
    PENDING --> CONFIRMED: payment captured (RabbitMQ) or owner confirms
    PENDING --> CANCELLED: customer or owner cancels
    CONFIRMED --> CANCELLED: cancelled later
```

---

## 10. Payments with Razorpay and Stripe

### 10.1 The idea

The app never touches card numbers. It asks Razorpay for a **payment link**, sends the customer
to Razorpay's own page, and Razorpay sends the customer back with a payment id. The app then asks
Razorpay "is payment X really captured?" before confirming anything.

![Booking and payment flow](images/05-booking-payment-flow.svg)

### 10.2 Step by step

**1. booking-service asks payment-service for a link** (right after saving the PENDING booking):

```java
// backend/booking-service/.../controller/BookingController.java (inside createBooking)
BookingDTO bookingDTO = BookingMapper.toDto(booking);
PaymentLinkResponse link = paymentFeignClient.createPaymentLink(bookingDTO, paymentMethod, jwt).getBody();
return ResponseEntity.ok(link);         // the frontend gets { payment_link_url, … }
```

**2. payment-service saves an order and creates the link:**

```java
// backend/payment-service/.../service/impl/PaymentServiceImpl.java (shortened)
PaymentOrder order = new PaymentOrder();
order.setAmount((long) booking.getTotalPrice());
order.setPaymentMethod(paymentMethod);
order.setBookingId(booking.getId());
order.setSalonId(booking.getSalonId());
order.setUserId(user.getId());
PaymentOrder savedOrder = paymentOrderRepository.save(order);          // status PENDING

RazorpayClient razorpay = new RazorpayClient(razorpayApiKey, razorpayApiSecret);
JSONObject req = new JSONObject();
req.put("amount", savedOrder.getAmount() * 100);       // Razorpay wants paise: ₹499 → 49900
req.put("currency", "INR");
req.put("customer", new JSONObject().put("name", user.getFullName()).put("email", user.getEmail()));
req.put("callback_url", "http://localhost:3000/payment-success/" + savedOrder.getId());
req.put("callback_method", "get");
PaymentLink link = razorpay.paymentLink.create(req);

savedOrder.setPaymentLinkId(link.get("id"));            // remember plink_… to find the order later
paymentOrderRepository.save(savedOrder);
```

💡 **Why multiply by 100?** Payment APIs use the smallest currency unit (paise, cents) to avoid
decimal rounding problems. Never store money as `double` in real systems; use whole numbers of
the smallest unit or `BigDecimal`.

**3. The frontend redirects the browser:**

```ts
// frontend/src/pages/customer/BookingPage.tsx
const res = await bookingsApi.create(salonId, method, { startTime: slot, serviceIds: selected })
window.location.href = res.payment_link_url      // leave our site, go to Razorpay
```

**4. Razorpay redirects back** to
`http://localhost:3000/payment-success/15?razorpay_payment_id=pay_…&razorpay_payment_link_id=plink_…&razorpay_payment_link_status=paid&…`

**5. The success page asks the backend to verify:**

```ts
// frontend/src/pages/payment/PaymentSuccessPage.tsx
paymentsApi.proceed(paymentId, paymentLinkId)   // PATCH /api/payments/proceed?paymentId=…&paymentLinkId=…
```

**6. payment-service verifies with Razorpay and publishes events:**

```java
// PaymentServiceImpl.proceedPayment (shortened)
if (paymentOrder.getStatus().equals(PaymentOrderStatus.PENDING)) {
    Payment payment = razorpay.payments.fetch(paymentId);       // ask Razorpay, don't trust the URL
    if ("captured".equals(payment.get("status"))) {
        bookingEventProducer.sentBookingUpdateEvent(paymentOrder);                 // → booking-queue
        notificationEventProducer.sentNotification(paymentOrder.getBookingId(),
                paymentOrder.getUserId(), paymentOrder.getSalonId());              // → notification-queue
        paymentOrder.setStatus(PaymentOrderStatus.SUCCESS);
        paymentOrderRepository.save(paymentOrder);
        return true;
    }
}
return false;
```

⚠️ **Never trust the redirect URL alone.** Anyone can type `?razorpay_payment_link_status=paid`
into the address bar. That is why the backend fetches the payment from Razorpay with the secret
key. In production you would also use a **webhook** (Razorpay calls your server directly) so the
booking is confirmed even if the customer closes the tab.

### 10.3 Stripe

If `paymentMethod=STRIPE`, `createStripePaymentLink` builds a Stripe Checkout `Session` with one
line item ("salon appointment booking", amount × 100 in USD) and returns `session.getUrl()`. The
success URL is the same `/payment-success/{orderId}`. Stripe needs a `STRIPE_API_KEY` secret.

### 10.4 Test mode

Both providers have **test keys** (Razorpay keys start with `rzp_test_`). With test keys no real
money moves. Use the test cards and UPI ids from Razorpay's documentation. Put the keys in
`backend/payment-service/src/main/resources/application-secrets.yml`:

```yaml
# backend/payment-service/src/main/resources/application-secrets.yml   (git-ignored, never commit)
DB_PASSWORD: "your-mysql-password"
RAZORPAY_API_KEY: "rzp_test_xxxxxxxxxxxx"
RAZORPAY_API_SECRET: "your-razorpay-test-secret"
STRIPE_API_KEY: "sk_test_xxxxxxxxxxxx"
```

---

## 11. Messaging with RabbitMQ

### 11.1 Why not just call booking-service with Feign?

You could. But then:

- If `notifications` is down, the payment request fails, even though the money was taken.
- The customer waits for booking *and* notifications to finish.
- `payment-service` must know about every service that cares about payments.

With a **message queue**, payment-service drops a message and moves on. RabbitMQ keeps the message
safely until the consumer is ready. If `notifications` was down for ten minutes, it processes the
waiting messages when it comes back.

| | Feign (synchronous) | RabbitMQ (asynchronous) |
|---|---|---|
| Caller waits for answer | yes | no |
| Works if receiver is down | no | yes, message waits in the queue |
| Gets a return value | yes | no |
| Good for | "I need this data now" (user profile, salon hours) | "Something happened, whoever cares can react" (payment done) |

### 11.2 The pieces

| Word | Meaning here |
|---|---|
| **Producer** | Sends messages: `BookingEventProducer`, `NotificationEventProducer` in payment-service |
| **Queue** | A named mailbox: `booking-queue`, `notification-queue` |
| **Consumer** | Reads messages: `BookingEventConsumer` (booking-service), `NotificationEventConsumer` (notifications) |
| **Message converter** | `Jackson2JsonMessageConverter`: Java object ↔ JSON message |

### 11.3 The code, end to end

**Declare the queues and the JSON converter** (payment-service, similar in the others):

```java
@Configuration
public class RabbitMQConfig {
    @Bean public Jackson2JsonMessageConverter jackson2JsonMessageConverter() { return new Jackson2JsonMessageConverter(); }

    @Bean public RabbitTemplate rabbitTemplate(ConnectionFactory cf, Jackson2JsonMessageConverter conv) {
        RabbitTemplate t = new RabbitTemplate(cf);
        t.setMessageConverter(conv);            // send JSON instead of Java serialization
        return t;
    }

    @Bean public Queue bookingQueue()      { return new Queue("booking-queue"); }
    @Bean public Queue notificationQueue() { return new Queue("notification-queue"); }
}
```

**Send** (payment-service):

```java
@Component
@RequiredArgsConstructor
public class BookingEventProducer {
    private final RabbitTemplate rabbitTemplate;
    public void sentBookingUpdateEvent(PaymentOrder paymentOrder) {
        rabbitTemplate.convertAndSend("booking-queue", paymentOrder);   // object → JSON → queue
    }
}
```

**Receive** (booking-service):

```java
@Configuration
@RequiredArgsConstructor
public class BookingEventConsumer {
    private final BookingService bookingService;

    @RabbitListener(queues = "booking-queue")                   // Spring calls this for each message
    public void bookingUpdateListener(PaymentOrder paymentOrder) throws Exception {
        bookingService.bookingSuccess(paymentOrder);             // set booking status = CONFIRMED
    }
}
```

**Receive** (notifications):

```java
@RabbitListener(queues = "notification-queue")
public void sentNotificationEventConsumer(Notification notification) throws Exception {
    notificationService.createNotification(notification);      // save { type: "BOOKING", description: "new booking got confirmed", … }
}
```

Connection settings in each `application.yml`:

```yaml
spring:
  rabbitmq:
    host: localhost
    port: 5672
    username: guest        # RabbitMQ's default local-only user
    password: guest
```

🧪 Open <http://localhost:15672> (guest / guest), click **Queues**. You see `booking-queue` and
`notification-queue`. Stop `notifications` in IntelliJ, make a test payment, and watch the
"Ready" count of `notification-queue` go to 1. Start `notifications` again and it goes back to 0.

---

## 12. The database design

![Database tables](images/06-database-tables.svg)

### 12.1 Database per service

Each service has its **own database** (schema) on the same MySQL server:

| Service | Database | Tables |
|---|---|---|
| user-service | `userdb_yt` | `user` |
| saloon-service | `salondb_yt` | `salon`, `salon_images` |
| category-service | `categorydb_yt` | `category` |
| service-offering | `servicesdb_yt` | `service_offering` |
| booking-service | `bookingdb_yt` | `booking`, `booking_service_ids` |
| payment-service | `paymentdb_yt` | `payment_order` |
| notifications | `notificationdb_yt` | `notification` |
| review | `reviewdb_yt` | `review` |

Hibernate may also create small `*_seq` tables for id generation because of
`GenerationType.AUTO`.

### 12.2 Entity relationship diagram

```mermaid
erDiagram
    USER ||--o| SALON : "owns (owner_id)"
    SALON ||--o{ CATEGORY : "has (salon_id)"
    SALON ||--o{ SERVICE_OFFERING : "offers (salon_id)"
    CATEGORY ||--o{ SERVICE_OFFERING : "groups (category_id)"
    USER ||--o{ BOOKING : "makes (customer_id)"
    SALON ||--o{ BOOKING : "receives (salon_id)"
    BOOKING }o--o{ SERVICE_OFFERING : "includes (booking_service_ids)"
    BOOKING ||--o| PAYMENT_ORDER : "paid by (booking_id)"
    BOOKING ||--o{ NOTIFICATION : "about (booking_id)"
    USER ||--o{ REVIEW : "writes (user_id)"
    SALON ||--o{ REVIEW : "gets (salon_id)"

    USER {
        bigint id PK
        string full_name
        string username
        string email
        string phone
        enum role
    }
    SALON {
        bigint id PK
        string name
        string city
        bigint owner_id
        time open_time
        time close_time
    }
    CATEGORY {
        bigint id PK
        string name
        bigint salon_id
    }
    SERVICE_OFFERING {
        bigint id PK
        string name
        int price
        int duration
        bigint salon_id
        bigint category_id
    }
    BOOKING {
        bigint id PK
        bigint salon_id
        bigint customer_id
        datetime start_time
        datetime end_time
        enum status
        int total_price
    }
    PAYMENT_ORDER {
        bigint id PK
        bigint amount
        enum status
        enum payment_method
        string payment_link_id
        bigint booking_id
    }
    NOTIFICATION {
        bigint id PK
        string type
        string description
        boolean is_read
        bigint booking_id
    }
    REVIEW {
        bigint id PK
        string review_text
        double rating
        bigint salon_id
        bigint user_id
    }
```

⚠️ These relationships are **logical**, not enforced by MySQL. Nothing stops a booking from
pointing at a salon id that was deleted. Keeping data consistent across services is the job of
the code (and in bigger systems, patterns like **Saga** and **eventual consistency**).

### 12.3 Look at the data yourself

```sql
-- in MySQL Workbench or the mysql command line
SHOW DATABASES;
USE bookingdb_yt;
SHOW TABLES;
SELECT id, salon_id, customer_id, start_time, end_time, status, total_price FROM booking;
SELECT * FROM booking_service_ids WHERE booking_id = 1;
```

`status` shows numbers because JPA stores enums by position (`ORDINAL`) when you do not add
`@Enumerated(EnumType.STRING)`: for `BookingStatus` the order in the enum file decides which
number means which status. Storing them as `STRING` is safer, because reordering the enum then
cannot silently change the meaning of old rows.

---

## 13. How the frontend was built, step by step

![Frontend structure](images/07-frontend-structure.svg)

### 13.1 Step 1: create the project with Vite

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install @mui/material @mui/icons-material @emotion/react @emotion/styled \
            react-router @tanstack/react-query axios zustand \
            react-hook-form zod @hookform/resolvers dayjs jwt-decode notistack
```

`vite.config.ts` pins the port to 3000, because the gateway's CORS list and the payment callback
URL both use `http://localhost:3000`:

```ts
export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true },   // fail instead of silently using 3001
})
```

`.env` holds the gateway URL (copy it from `.env.example`):

```bash
VITE_API_BASE_URL=http://localhost:5000
```

Only variables starting with `VITE_` are visible to browser code, through `import.meta.env`.

⚠️ Anything in a frontend `.env` file ends up inside the JavaScript the browser downloads. Never
put secrets there. The gateway URL is fine; an API secret is not.

### 13.2 Step 2: the entry point

```tsx
// src/main.tsx
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>            {/* MUI colours, fonts, shapes */}
      <CssBaseline />                        {/* consistent base CSS */}
      <SnackbarProvider maxSnack={3}>        {/* toast messages */}
        <QueryClientProvider client={queryClient}>   {/* server-state cache */}
          <RouterProvider router={router} />         {/* URL → page */}
        </QueryClientProvider>
      </SnackbarProvider>
    </ThemeProvider>
  </StrictMode>,
)
```

Each `Provider` makes something available to every component inside it. Think of them as
layers of an onion around the app.

### 13.3 Step 3: routes and guards

```tsx
// src/router.tsx (shortened)
export const router = createBrowserRouter([
  { element: <AppShell />, children: [                         // top bar on every page
    { index: true, element: <LandingPage /> },                 // "/"
    { element: <GuestOnly />, children: [                      // only when logged OUT
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
    ]},
    { element: <RequireAuth />, children: [                    // only when logged IN
      { path: 'salons', element: <SalonListPage /> },
      { path: 'salons/:salonId', element: <SalonDetailPage /> },
      { path: 'salons/:salonId/book', element: <BookingPage /> },
      { path: 'bookings', element: <MyBookingsPage /> },
      { path: 'payment-success/:orderId', element: <PaymentSuccessPage /> },
      { element: <RequireRole roles={['SALON_OWNER', 'ADMIN']} />, children: [   // owners only
        { path: 'owner', element: <OwnerLayout />, children: [
          { index: true, element: <OwnerDashboardPage /> },
          { path: 'services', element: <OwnerServicesPage /> },
          { path: 'bookings', element: <OwnerBookingsPage /> },
          // …
        ]},
      ]},
    ]},
    { path: '*', element: <NotFoundPage /> },
  ]},
])
```

Pages are loaded with `lazy(() => import('./pages/…'))`, so the browser downloads a page's code
only when you open it (**code splitting**). That is why `dist/assets/` contains one small file per
page after `npm run build`.

A guard is a tiny component that either renders `<Outlet />` (the child route) or redirects:

| Guard | Shows children when | Otherwise |
|---|---|---|
| `GuestOnly` | no token | redirect to your home (`/salons` or `/owner`) |
| `RequireAuth` | a token exists | redirect to `/login` and remember where you wanted to go |
| `RequireRole` | role is in the list | redirect to your home |

### 13.4 Step 4: the login session store (Zustand)

```ts
// src/store/authStore.ts
export const useAuthStore = create<AuthState>()(
  persist(                                         // save to localStorage automatically
    (set) => ({
      jwt: null, refreshToken: null, role: null, user: null,
      setTokens: (jwt, refreshToken, role) => set({ jwt, refreshToken, role }),
      setUser: (user) => set((s) => ({ user, role: user.role ?? s.role })),
      logout: () => set({ jwt: null, refreshToken: null, role: null, user: null }),
    }),
    { name: 'salon-auth' },                        // the localStorage key
  ),
)
```

Any component can read it: `const role = useAuthStore((s) => s.role)`. Non-React code (like Axios
interceptors) can read it too: `useAuthStore.getState().jwt`.

🧪 Log in, press F12 → *Application* → *Local Storage* → `http://localhost:3000` → `salon-auth`.
That is your session. Delete it and refresh: you are logged out.

### 13.5 Step 5: one Axios client for every request

```ts
// src/api/client.ts (core ideas)
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL })

// 1. Before every request: attach the token
api.interceptors.request.use((config) => {
  const { jwt } = useAuthStore.getState()
  if (jwt && !config.url?.startsWith('/auth/')) config.headers.Authorization = `Bearer ${jwt}`
  return config
})

// 2. After every response: handle errors in one place
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true
      const jwt = await refreshAccessToken()          // GET /auth/access-token/refresh-token/{token}
      error.config.headers.Authorization = `Bearer ${jwt}`
      return api(error.config)                        // retry the original request once
    }
    return Promise.reject(toApiError(error))          // turn into a friendly message
  },
)
```

Then one small file per backend service keeps URLs in one place:

```ts
// src/api/bookings.ts
export const bookingsApi = {
  create: (salonId: number, paymentMethod: PaymentMethod, body: BookingRequest) =>
    http.post<PaymentLinkResponse>('/api/bookings', body, { params: { salonId, paymentMethod } }),
  mine: () => http.get<Booking[]>('/api/bookings/customer'),
  forMySalon: () => http.get<Booking[]>('/api/bookings/salon'),
  updateStatus: (id: number, status: BookingStatus) =>
    http.put<Booking>(`/api/bookings/${id}/status`, null, { params: { status } }),
}
```

💡 **Interceptors** are the frontend version of a gateway filter: code that runs around every
request. Writing it once means no page ever forgets the token.

### 13.6 Step 6: TanStack Query for server data

Without a library you would write, in every page, `useState` for data, `useState` for loading,
`useState` for error, a `useEffect` that calls the API, and logic to refetch after changes.
TanStack Query does all of that:

```ts
// src/hooks/queries.ts
export const useMyBookings = () =>
  useQuery({ queryKey: ['bookings', 'mine'], queryFn: bookingsApi.mine })

export const useUpdateBookingStatus = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }) => bookingsApi.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),   // refetch every bookings list
  })
}
```

```tsx
// in a page
const { data, isLoading, isError, error } = useMyBookings()
if (isLoading) return <Loading />
if (isError) return <ErrorState error={error} />
return <BookingsTable rows={data} />
```

| Word | Meaning |
|---|---|
| `queryKey` | The cache key. Same key = same cached data, shared by every component |
| `queryFn` | The function that fetches the data |
| `staleTime` | How long data counts as fresh before refetching (30 s here) |
| `useMutation` | For POST/PUT/DELETE |
| `invalidateQueries` | "This data changed, fetch it again" |
| `refetchInterval` | Poll every N ms (notifications refresh every 60 s) |

### 13.7 Step 7: forms with React Hook Form and Zod

```tsx
// src/pages/auth/LoginPage.tsx (shortened)
const schema = z.object({
  email: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
})
type Form = z.infer<typeof schema>                     // TypeScript type generated from the schema

const { register, handleSubmit, formState: { errors, isSubmitting } } =
  useForm<Form>({ resolver: zodResolver(schema) })

<form onSubmit={handleSubmit(onSubmit)}>
  <TextField label="Email" {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
  <TextField label="Password" type="password" {...register('password')} />
  <Button type="submit" loading={isSubmitting}>Log in</Button>
</form>
```

One schema gives you validation rules, error messages *and* the TypeScript type.

### 13.8 Step 8: the booking page, from click to redirect

`src/pages/customer/BookingPage.tsx` puts everything together:

1. Reads `salonId` from the URL (`useParams`) and pre-selected services from `?services=4,9`.
2. Loads the salon (`useSalon`), its services (`useServices`) and the booked slots for the chosen
   date (`useBookedSlots`).
3. Adds up price and duration of the ticked services.
4. Calls `buildSlots(...)` to draw available and unavailable slot buttons.
5. On *Book*: `bookingsApi.create(...)` → gets `payment_link_url` → `window.location.href = …`.
6. On error (for example "slot not available"), shows the message and refetches the slots.

### 13.9 Step 9: TypeScript types mirror the Java DTOs

```ts
// src/types/api.ts (example)
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED'
export interface Booking {
  id: number
  salonId: number
  customerId: number
  startTime: string        // "2026-12-20T10:00:00" (LocalDateTime arrives as a string)
  endTime: string
  serviceIds: number[]
  status: BookingStatus
  totalPrice: number
}
```

If the backend renames a field, you update this one file and TypeScript shows every place that
breaks. That safety is the main reason to use TypeScript.

### 13.10 Useful frontend commands

| Command | Does |
|---|---|
| `npm install` | Download libraries into `node_modules/` (never commit that folder) |
| `npm run dev` | Start the dev server on <http://localhost:3000> with hot reload |
| `npm run build` | Type-check (`tsc -b`) and build optimised files into `dist/` |
| `npm run preview` | Serve the built `dist/` folder locally |
| `npm run lint` | Run oxlint |

---

## 14. Following a request from click to database and back

![Journey of one request](images/02-request-journey.svg)

Let us follow **"Asha opens My bookings"** in full detail.

1. **React.** The `/bookings` route renders `MyBookingsPage`, which calls `useMyBookings()`.
   TanStack Query has nothing cached, so it calls `bookingsApi.mine()`.
2. **Axios.** The request interceptor reads the token from Zustand and sends
   `GET http://localhost:5000/api/bookings/customer` with `Authorization: Bearer eyJ…`.
3. **Browser.** Because 3000 ≠ 5000, the browser may first send an `OPTIONS` pre-flight. The
   gateway's CORS config answers "yes, localhost:3000 is allowed".
4. **Gateway, security.** The JWT filter checks the signature with Keycloak's cached public keys,
   checks `exp`, converts `CUSTOMER` into `ROLE_CUSTOMER`, and sees `/api/bookings/**` allows it.
5. **Gateway, routing.** The path matches the `BOOKING-SERVICE` route. The `lb://` URI makes the
   gateway look up `BOOKING-SERVICE` in its copy of the Eureka registry and pick an instance.
6. **booking-service, controller.** Spring MVC finds `@GetMapping("/customer")` in
   `BookingController` and passes the `Authorization` header in as `jwt`.
7. **Feign to user-service.** `userFeignClient.getUserProfile(jwt)`. user-service calls
   Keycloak's `/userinfo` with the same token, gets the email, loads the `User` row and returns
   `{ id: 7, … }`.
8. **Service and repository.** `bookingService.getBookingsByCustomer(7)` →
   `bookingRepository.findByCustomerId(7)` → Hibernate runs
   `select … from booking b1_0 where b1_0.customer_id=?` (you can see this line in the console
   because `show-sql` is on) and a second query per booking for `booking_service_ids`.
9. **Mapping.** Each `Booking` entity becomes a `BookingDTO`; Jackson turns the set into JSON.
10. **Back out.** booking-service → gateway → browser, `200 OK` with a JSON array.
11. **React again.** TanStack Query stores the array under `['bookings','mine']`, the component
    re-renders, MUI draws the table. For each booking the page also fetches the salon name and
    service names (cached, so repeated salons cost nothing).

🧪 Open DevTools → *Network*, refresh *My bookings*, click the `customer` request. Look at
*Headers* (see your Bearer token), *Response* (the JSON) and *Timing*. Then watch the IntelliJ
console of `booking-service` and `user-service` at the same moment.

### 14.1 The full booking-and-payment journey as a sequence diagram

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant UI as React
    participant GW as Gateway
    participant BS as booking-service
    participant US as user-service
    participant SS as saloon-service
    participant SO as service-offering
    participant PS as payment-service
    participant RZ as Razorpay
    participant MQ as RabbitMQ
    participant NS as notifications

    C->>UI: choose services, date, slot, click Book
    UI->>GW: POST /api/bookings?salonId=3&paymentMethod=RAZORPAY
    GW->>BS: forward (JWT valid)
    BS->>US: GET /api/users/profile
    BS->>SS: GET /api/salons/3
    BS->>SO: GET /api/service-offering/list/4,9
    BS->>BS: check hours + overlaps, save Booking(PENDING)
    BS->>PS: POST /api/payments/create
    PS->>PS: save PaymentOrder(PENDING)
    PS->>RZ: create payment link
    RZ-->>PS: short_url, plink id
    PS-->>BS: { payment_link_url }
    BS-->>UI: { payment_link_url }
    UI->>RZ: redirect browser, customer pays
    RZ-->>UI: redirect to /payment-success/{orderId}?razorpay_payment_id=…
    UI->>GW: PATCH /api/payments/proceed?paymentId&paymentLinkId
    GW->>PS: forward
    PS->>RZ: fetch payment, status = captured?
    PS->>MQ: booking-queue (PaymentOrder)
    PS->>MQ: notification-queue (NotificationDTO)
    PS-->>UI: true
    MQ->>BS: booking status → CONFIRMED
    MQ->>NS: save notification
    UI->>C: "Booking confirmed"
```

---

## 15. Configuration and secrets

### 15.1 The rule

**Secrets never go into Git.** A secret is anything that gives access: database passwords,
Keycloak client secrets, admin passwords, payment API keys. Once pushed to a public GitHub repo,
bots find them within minutes.

### 15.2 How this project does it

1. `application.yml` (committed) only contains *placeholders*:
   ```yaml
   password: ${DB_PASSWORD}
   keycloak:
     client-secret: ${KEYCLOAK_CLIENT_SECRET}
   ```
2. `application.yml` also imports an optional file:
   ```yaml
   spring:
     config:
       import: optional:classpath:application-secrets.yml
   ```
3. Each module has `application-secrets.example.yml` (committed) showing *which* keys are needed,
   with fake values:
   ```yaml
   DB_PASSWORD: "your-mysql-password"
   ```
4. You copy it to `application-secrets.yml` and fill in real values. The root `.gitignore`
   contains `**/application-secrets.yml`, so Git never sees it.
5. Environment variables with the same name win over the file, which is how servers and Docker
   pass secrets in production.

| Variable | Used by | Example placeholder |
|---|---|---|
| `DB_USERNAME`, `DB_PASSWORD` | every service with a database | `root`, `your-mysql-password` |
| `KEYCLOAK_CLIENT_SECRET` | user-service | `your-client-secret` |
| `KEYCLOAK_CLIENT_UUID` | user-service | `00000000-0000-0000-0000-000000000000` |
| `KEYCLOAK_ADMIN_USERNAME`, `KEYCLOAK_ADMIN_PASSWORD` | user-service | `admin`, `your-admin-password` |
| `RAZORPAY_API_KEY`, `RAZORPAY_API_SECRET` | payment-service | `rzp_test_xxxx`, `your-test-secret` |
| `STRIPE_API_KEY` | payment-service | `sk_test_xxxx` |
| `MYSQL_ROOT_PASSWORD` | docker-compose (`.env` at the project root) | `change-me` |
| `VITE_API_BASE_URL` | frontend (`.env`) | `http://localhost:5000` |

### 15.3 Check before you push

```bash
git status                          # application-secrets.yml and .env must NOT be listed
git check-ignore -v backend/user-service/src/main/resources/application-secrets.yml   # shows which rule ignores it
```

⚠️ If you ever commit a secret by mistake, deleting the file in the next commit is **not enough**:
it stays in history. Rotate (change) the secret in Keycloak / Razorpay / MySQL right away.

---

## 16. Docker and Docker Compose

### 16.1 Containers in one paragraph

A **container image** is a package with a program and everything it needs (Java, libraries,
config). A **container** is a running copy of an image. Docker runs containers the same way on
every machine, so "it works on my machine" problems disappear.

### 16.2 What runs in Docker here

During development only the infrastructure runs in Docker:

```bash
# RabbitMQ with the management web UI
docker run -d --name salon-rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management

# Keycloak in development mode (pick your own admin password)
docker run -d --name salon-keycloak -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=<your-admin-password> \
  quay.io/keycloak/keycloak:26.0 start-dev
```

| Flag | Meaning |
|---|---|
| `-d` | run in the background (detached) |
| `--name` | a friendly name, so you can `docker stop salon-rabbitmq` |
| `-p 8080:8080` | map port 8080 on your PC to port 8080 in the container |
| `-e KEY=value` | set an environment variable inside the container |

Useful commands: `docker ps` (running containers), `docker logs salon-keycloak`,
`docker stop …`, `docker start …`.

### 16.3 Building images of the services with Jib

Each `pom.xml` has the Jib plugin:

```xml
<plugin>
  <groupId>com.google.cloud.tools</groupId>
  <artifactId>jib-maven-plugin</artifactId>
  <version>3.4.4</version>
  <configuration>
    <to><image>pkkc40/salon-booking-yt:v1</image></to>
  </configuration>
</plugin>
```

`mvn compile jib:dockerBuild` builds a Docker image of the service without writing a
`Dockerfile`. Jib puts dependencies, resources and classes in separate layers, so rebuilding after
a small code change is fast.

### 16.4 docker-compose.yml

`docker-compose.yml` (at the project root) describes the system as containers: one MySQL
container per database (`userdb`, `bookingdb`, …), then `eurekaserver`, the services and the
gateway, all on one network called `pkkc40`. Things to notice:

- **Service names are hostnames.** Inside the network, `booking` reaches its database at
  `jdbc:mysql://bookingdb:3306/bookingdb`, not `localhost`.
- **Config is overridden by environment variables.** `SPRING_DATASOURCE_URL`,
  `EUREKA_CLIENT_SERVICEURL_DEFAULTZONE` and so on replace the values in `application.yml`
  (Spring maps `SPRING_DATASOURCE_URL` to `spring.datasource.url` automatically).
- **`depends_on` + `healthcheck`.** A service waits until its database container answers
  `mysqladmin ping`.
- **`${MYSQL_ROOT_PASSWORD}`** comes from `.env` at the project root (git-ignored). Copy
  `.env.example` to `.env` and choose a password.

```bash
cd salon-booking-fullstack  # the project root
docker compose up -d        # start everything in the file
docker compose ps           # see status and health
docker compose logs -f booking
docker compose down         # stop and remove the containers
```

⚠️ The compose file does not include every piece yet (for example Keycloak, RabbitMQ, payment
secrets). Day to day, the project is run from IntelliJ as described next. Completing the compose
file is a good DevOps exercise.

---

## 17. Running the whole thing on your laptop

The detailed version, with Keycloak screenshots-in-words and troubleshooting, is in
[docs/LOCAL-SETUP.md](../LOCAL-SETUP.md). The short version:

1. **MySQL** running on `localhost:3306` (Windows service). The databases are created
   automatically (`createDatabaseIfNotExist=true` or by Hibernate) the first time each service
   starts, if your MySQL user is allowed to create databases.
2. **RabbitMQ and Keycloak** in Docker (commands in 16.2).
3. **Keycloak, once:** in the `master` realm create a confidential client `salon-booking-client`
   (client authentication on, direct access grants on), add client roles `CUSTOMER`,
   `SALON_OWNER`, `ADMIN`, copy the client secret and the client's internal UUID.
4. **Secrets:** copy every `application-secrets.example.yml` to `application-secrets.yml` and
   fill in your values.
5. **Start the backend in IntelliJ in this order:**
   1. `EurekaServerApplication` → wait until <http://localhost:8070> opens
   2. user, saloon, category, service-offering, booking, payment, notifications, review
   3. `GatewayServerApplication` last
   4. Refresh Eureka: 9 applications should be listed (8 services + gateway)
6. **Start the frontend in VS Code:**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev          # http://localhost:3000
   ```
7. **Try it:** sign up as a salon owner, create a salon, a category and a service. Sign up as a
   customer in another browser (or a private window), book that service, pay with a Razorpay test
   method, then check *My bookings* and the owner's dashboard.

💡 **Why start Eureka first and the gateway last?** Services register with Eureka on start-up, and
the gateway can only route to names already in the registry. Starting in another order works
eventually (registries refresh every 30 seconds) but you may see `503` errors for a minute.

---

## 18. Debugging: common errors and what they mean

| You see | Most likely cause | What to do |
|---|---|---|
| `Port 5005 was already in use` | The service is already running (maybe in another IntelliJ run window) | Stop the old one, or `netstat -ano \| findstr :5005` then end that PID |
| `Communications link failure` / `Access denied for user 'root'` | MySQL not running, or wrong `DB_PASSWORD` | Start the MySQL service; check `application-secrets.yml` |
| `Could not resolve placeholder 'DB_PASSWORD'` | Secrets file missing and no env var | Copy `application-secrets.example.yml` → `application-secrets.yml` |
| Browser: `blocked by CORS policy` | Frontend not on port 3000, or gateway not running | Use port 3000, start the gateway, check `SecurityConfig.corsConfigurationSource` |
| `401 Unauthorized` from gateway | Missing, malformed or expired token, or Keycloak not reachable for its keys | Log in again; check Keycloak at <http://localhost:8080> |
| `403 Forbidden` | Token is fine but the role is wrong (customer calling an owner URL) | Log in as the right role; check the user's client role in Keycloak |
| `503 Service Unavailable` from gateway | The target service is not registered in Eureka | Start it; wait 30 s; check <http://localhost:8070> |
| `FeignException$NotFound` / `$InternalServerError` in logs | The called service returned 404/500 | Read the *called* service's console for the real exception |
| `UnknownHostException` for a service name | Feign name does not match `spring.application.name` | Compare `@FeignClient("…")` with the target's application name |
| `slot not avalilable, choose different time.` | Overlap with an existing booking | Expected behaviour: pick another slot |
| `Booking time must be within salon's working hours` | Start before opening or end after closing | Pick an earlier slot or fewer services |
| Signup fails with `Failed to assign new role` | Wrong `KEYCLOAK_CLIENT_UUID`, or the roles do not exist on the client | Copy the UUID from the client's URL in the Keycloak admin console; create the 3 roles |
| `AmqpConnectException: Connection refused` | RabbitMQ not running | `docker start salon-rabbitmq` |
| Payment succeeds but booking stays `PENDING` | `/api/payments/proceed` never ran (tab closed) or RabbitMQ/booking-service was down | Check queue counts in RabbitMQ UI; the owner can confirm manually |

**General debugging habits**

1. Read the **first** exception in the console, not the last; the rest is usually a consequence.
2. Find the "Caused by:" line. It names the real problem.
3. Reproduce with curl or Postman to separate frontend problems from backend problems.
4. Put a breakpoint in IntelliJ (click the gutter, then *Debug* instead of *Run*) and step through.
5. Check the Network tab: is the request URL, method, header and body what you expected?

---

## 19. Things to improve (practice exercises)

Real projects always have rough edges. Fixing these is the best way to learn, and talking about
them shows maturity in an interview. Each one is small enough for a weekend.

| # | Area | What is there now | What to try |
|---|---|---|---|
| 1 | Errors | `GlobalExceptionHandler` answers errors with `200 OK` | Return `400`/`404`/`500` with `ResponseEntity.status(...)`; create custom exceptions like `SalonNotFoundException` everywhere instead of `throw new Exception(...)` |
| 2 | Security | `User` entity stores the password in `userdb_yt` | Keycloak already owns passwords: remove the field from the entity and the signup code |
| 3 | Security | `KeycloakService.fetchUserprofileByJwt` prints the token with `System.out.println` | Remove it; never log tokens or passwords. Use SLF4J (`log.info`) for other logs |
| 4 | Security | `PUT /api/bookings/{id}/status` and `GET /api/notifications/user/{userId}` do not check *whose* booking or notifications they are | Load the current user and check ownership (customer owns the booking, or owner owns the salon) |
| 5 | Auth | `getAdminAccessToken` always sends `grant_type=password`, so the refresh-token endpoint cannot work and users are logged out when the token expires | Use the `grantType` parameter and send `refresh_token` correctly |
| 6 | Bug | `GET /api/bookings/report` computes a report and then returns `ResponseEntity.ok(null)` | Return the report and show it on the owner dashboard |
| 7 | Bug | Stripe cancel URL is `http://localhost.3000/payment-cancel` (dot instead of colon) | Fix it, and move both URLs to configuration |
| 8 | Config | Keycloak base URL, realm and callback URLs are hard-coded constants | Read them from `application.yml` (`keycloak.base-url` already exists) |
| 9 | Config | Gateway YAML spells the key `resource server:` with a space | Use the documented spelling `resourceserver:` |
| 10 | Data | Enums stored as numbers (`ORDINAL`) | Add `@Enumerated(EnumType.STRING)` (needs a data migration for existing rows) |
| 11 | Concurrency | Two customers can book the same slot at the same moment | Add `@Transactional` with a lock, or a unique constraint, or optimistic locking (`@Version`) |
| 12 | Payments | Confirmation depends on the customer's browser coming back | Add a Razorpay **webhook** endpoint and verify its signature |
| 13 | Resilience | If user-service is slow, every service waits | Add **Resilience4j** circuit breaker, timeouts and retries on Feign clients |
| 14 | HTTP | `GET /api/users/profile` returns `201 Created` | A GET should return `200 OK` |
| 15 | Validation | Request DTOs are not validated | Add `@Valid` + `@NotNull`, `@Positive` etc. on DTOs |
| 16 | Tests | Only the default "context loads" tests exist | Unit-test `isTimeSlotAvailable` with JUnit 5 + Mockito; test controllers with `@WebMvcTest`; test `buildSlots` with Vitest |
| 17 | DevOps | No CI | Add a GitHub Actions workflow that runs `mvn -B verify` for each module and `npm ci && npm run build` |
| 18 | Ops | No central config or tracing | Try Spring Cloud Config Server, Micrometer Tracing + Zipkin, and Actuator health endpoints |
| 19 | Keycloak | Uses the `master` realm | Create a dedicated `salon` realm (master is for Keycloak admins) |
| 20 | Docker | Compose file is incomplete | Add Keycloak, RabbitMQ, the missing services and the frontend, so `docker compose up` runs everything |

🧪 A good first exercise: **#16**. Write a JUnit test for `BookingServiceImpl.isTimeSlotAvailable`
with a mocked `BookingRepository` that returns one booking from 10:00 to 11:00, then assert that
10:30–11:30 throws and 11:00–11:30 does not.

---

## 20. Glossary

| Term | Meaning |
|---|---|
| **API** | A set of URLs (or methods) one program offers to others |
| **API Gateway** | The single entry point that routes, secures and filters all requests |
| **Bean** | An object created and managed by Spring |
| **Circuit breaker** | Stops calling a failing service for a while so failures don't spread |
| **CORS** | Browser rule about which websites may call which servers |
| **CRUD** | Create, Read, Update, Delete |
| **DTO** | Data Transfer Object, a plain class for sending data |
| **Dependency Injection** | Spring passes objects a class needs instead of the class creating them |
| **Entity** | A Java class mapped to a database table (`@Entity`) |
| **Eureka** | Netflix's service registry, used through Spring Cloud |
| **Feign** | Declarative HTTP client: write an interface, Spring implements it |
| **Hibernate** | The ORM that turns entities into SQL |
| **Idempotent** | Doing it twice has the same effect as once (`PUT`, `DELETE` should be) |
| **JPA** | Java Persistence API, the standard for ORM in Java |
| **JPQL** | Query language like SQL but using entity and field names |
| **JSON** | Text format for data: `{"key": "value"}` |
| **JWT** | JSON Web Token, a signed token carrying user info and roles |
| **JWKS** | JSON Web Key Set, the public keys used to verify JWTs |
| **Keycloak** | Open-source identity server (login, users, roles, tokens) |
| **Load balancing** | Spreading requests across several copies of a service (`lb://`) |
| **Lombok** | Library that generates boilerplate code from annotations |
| **Maven** | Java build and dependency tool (`pom.xml`) |
| **Microservice** | A small, independently deployable service owning one business area |
| **OAuth2 / OIDC** | Standards for authorization and identity |
| **ORM** | Object-Relational Mapping: objects ↔ tables |
| **Payment link** | A URL to a provider-hosted payment page |
| **Port** | A number that identifies a program on a machine |
| **Queue** | A mailbox in a message broker where messages wait for a consumer |
| **RabbitMQ** | A message broker implementing AMQP |
| **Repository** | Interface for database access (`JpaRepository`) |
| **REST** | Style of HTTP API: nouns in URLs, verbs as methods |
| **Role** | A label that grants permissions (`CUSTOMER`, `SALON_OWNER`, `ADMIN`) |
| **SPA** | Single-Page Application: one HTML page, JavaScript swaps the content |
| **Service registry** | A list of running services and their addresses |
| **TanStack Query** | React library for fetching and caching server data |
| **TypeScript** | JavaScript with static types |
| **Vite** | Fast frontend dev server and build tool |
| **Webhook** | A URL on your server that another service calls when something happens |
| **Zustand** | Small React state-management library |

---

## 21. Interview questions this project prepares you for

**Q1. Why microservices instead of a monolith?** Independent deployment and scaling, a clear
owner per business area, and failure isolation. The costs are network calls, distributed data,
harder debugging and more moving parts. For a small team a well-structured monolith is often the
better start.

**Q2. What does Eureka do and what happens if it goes down?** It is a registry where services
register and look each other up by name. Clients cache the registry, so existing calls keep
working for a while; new instances cannot register until it is back. In production you run
several Eureka nodes.

**Q3. What does the API gateway do in this project?** Single entry point on port 5000, routing by
path to `lb://SERVICE-NAME`, JWT validation with Keycloak's public keys, role checks per path, and
CORS for the React app.

**Q4. How does a JWT work and how does the gateway validate it without calling Keycloak each
time?** Header.payload.signature. Keycloak signs with its private key; the gateway downloads the
public keys from the JWKS endpoint once, caches them, and verifies the signature and `exp`
locally.

**Q5. Difference between authentication and authorization?** Authentication: proving who you are
(login with Keycloak). Authorization: what you may do (`hasAnyRole("SALON_OWNER")`).

**Q6. Feign vs RestTemplate vs WebClient?** RestTemplate is the classic blocking client (used for
Keycloak calls here). Feign is declarative and integrates with Eureka/load balancing (used between
services). WebClient is the reactive, non-blocking client (and RestClient is the newer synchronous
one).

**Q7. Why RabbitMQ after payment instead of Feign?** Decoupling and reliability: payment does not
wait, and if booking or notifications is down the message waits in the queue.

**Q8. How do you prevent double booking?** Validate overlaps on the server (`start < e && end > s`),
and handle concurrency with a transaction plus locking, a unique constraint, or optimistic locking.

**Q9. What is `ddl-auto` and what would you use in production?** Controls schema generation. `update`
for development; `validate` or `none` with Flyway/Liquibase migrations in production.

**Q10. Why database per service? How do you get data from another service?** Loose coupling and
independent deployment. You call the owning service's API (Feign) or keep a local copy updated by
events. No cross-database JOINs.

**Q11. How are secrets handled?** Environment variables with a git-ignored
`application-secrets.yml` fallback imported by `spring.config.import`; example files with
placeholders are committed.

**Q12. What is CORS and why does only the browser enforce it?** A browser security rule that stops
scripts from one origin reading responses from another unless the server allows it. Server-to-server
calls and tools like Postman are not affected.

**Q13. Explain `@RequiredArgsConstructor` and constructor injection.** Lombok generates a
constructor for `final` fields; Spring uses that constructor to inject dependencies. Fields can be
`final`, and the class is easy to test.

**Q14. In React, what is the difference between Zustand and TanStack Query here?** Zustand holds
client state (the login session). TanStack Query holds server state (salons, bookings) with caching,
refetching and invalidation.

**Q15. How does the frontend handle an expired token?** The Axios response interceptor catches
401, calls the refresh endpoint once (shared by parallel requests), retries the original request,
and logs the user out if refresh fails.

**Q16. What would you improve in this project?** Pick three from [section 19](#19-things-to-improve-practice-exercises)
and explain *why*, for example error status codes, a payment webhook, and circuit breakers.

---

## 22. Your learning path

![Learning path](images/09-learning-path.svg)

A realistic plan if you study 2 to 3 hours a day:

| Week | Focus | Do this in the project |
|---|---|---|
| 1 | Core Java: OOP, collections, streams, exceptions, `java.time` | Read `BookingServiceImpl`; rewrite `getSalonReport` with streams by yourself |
| 2 | SQL and MySQL | Explore every `*_yt` database; write queries for "bookings per salon per day" |
| 3 | HTTP, REST, Postman | Call every endpoint in [docs/API.md](../API.md) with Postman and a real token |
| 4 | Spring Boot basics | Build a tiny "notes" service from scratch with controller/service/repository |
| 5 | Spring Data JPA and validation | Add `@Valid` checks (exercise 15) and custom exceptions (exercise 1) |
| 6 | Spring Cloud: Eureka, Gateway, Feign | Add a new service (for example "offers") and route it through the gateway |
| 7 | Security: OAuth2, JWT, Keycloak | Do exercises 3, 4 and 5 |
| 8 | Messaging | Send a "booking cancelled" event and create a notification for it |
| 9 | HTML, CSS, JavaScript, TypeScript | Read `src/utils` and `src/types`; write `format.ts` helpers yourself |
| 10 | React basics: components, props, state, hooks | Rebuild `SalonCard` from memory |
| 11 | React Router, TanStack Query, forms | Add a "favourite salons" page that uses a new query |
| 12 | Testing, Docker, Git, CI | Exercises 16, 17 and 20; push to GitHub with a clean README |

**Last advice:** do not just read the code, *change* it. Break something on purpose, watch the
error, fix it. Every error message you have seen once is one you will solve in seconds at work.

---

*Diagrams in this guide are SVG files in [`images/`](images/). Mermaid diagrams render on GitHub
and in VS Code with a Mermaid preview extension. Related docs:
[Architecture](../ARCHITECTURE.md) · [API reference](../API.md) · [Local setup](../LOCAL-SETUP.md) ·
[Project README](../../README.md).*
