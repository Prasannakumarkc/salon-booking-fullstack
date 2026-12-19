# API reference

All requests go through the gateway at `http://localhost:5000`. Except for `/auth/**`, every
request needs a Keycloak access token:

```
Authorization: Bearer <jwt>
```

Get a token with `POST /auth/login`.

## Auth (user-service)

| Method | Path | Description |
|---|---|---|
| POST | `/auth/signup` | Register. Body: `{ fullName, email, username, password, role }`, where `role` is `CUSTOMER` or `SALON_OWNER` |
| POST | `/auth/login` | Log in. Body: `{ email, password }`. Returns `{ jwt, refreshToken, role, message }` |
| GET | `/auth/access-token/refresh-token/{refreshToken}` | Get a new access token |

## Users (user-service)

| Method | Path | Description |
|---|---|---|
| GET | `/api/users/profile` | Current user from the JWT |
| GET | `/api/users` | All users |
| GET | `/api/users/{id}` | User by id |
| POST | `/api/users` | Create a user record |
| PUT | `/api/users/{id}` | Update a user |
| DELETE | `/api/users/{id}` | Delete a user |

## Salons (saloon-service)

| Method | Path | Description |
|---|---|---|
| GET | `/api/salons` | All salons |
| GET | `/api/salons/{salonId}` | Salon by id |
| GET | `/api/salons/search?city=Pune` | Search salons by city |
| GET | `/api/salons/owner` | Salon of the logged-in owner |
| POST | `/api/salons` | Create a salon (owner). Body: name, address, city, phoneNumber, email, openTime, closeTime, images |
| PUT | `/api/salons/{salonId}` | Update a salon (owner) |

## Categories (category-service)

| Method | Path | Description |
|---|---|---|
| GET | `/api/categories/salon/{salonId}` | Categories of a salon |
| GET | `/api/categories/{id}` | Category by id |
| POST | `/api/categories/salon-owner` | Create a category for the owner's salon. Body: `{ name, image }` |
| GET | `/api/categories/salon-owner/salon/{salonId}/category/{id}` | Category by id within a salon |
| DELETE | `/api/categories/salon-owner/{id}` | Delete a category |

## Services (service-offering)

| Method | Path | Description |
|---|---|---|
| GET | `/api/service-offering/salon/{salonId}` | Services of a salon (optional `?categoryId=`) |
| GET | `/api/service-offering/{id}` | Service by id |
| GET | `/api/service-offering/list/{ids}` | Several services, comma-separated ids |
| POST | `/api/service-offering/salon-owner` | Create a service. Body: `{ name, description, price, duration, category, image }` |
| PUT | `/api/service-offering/salon-owner/{id}` | Update a service |

## Bookings (booking-service)

| Method | Path | Description |
|---|---|---|
| POST | `/api/bookings?salonId={id}&paymentMethod=RAZORPAY` | Create a booking and get a payment link. Body: `{ startTime, serviceIds: [..] }` |
| GET | `/api/bookings/customer` | Bookings of the logged-in customer |
| GET | `/api/bookings/salon` | Bookings of the logged-in owner's salon |
| GET | `/api/bookings/{bookingId}` | Booking by id |
| PUT | `/api/bookings/{bookingId}/status?status=CONFIRMED` | Change status: `PENDING`, `CONFIRMED`, `CANCELLED` |
| GET | `/api/bookings/slots/salon/{salonId}/date/{date}?date=YYYY-MM-DD` | Booked slots of a salon on a day |
| GET | `/api/bookings/report` | Earnings and booking stats for the owner's salon |

## Payments (payment-service)

| Method | Path | Description |
|---|---|---|
| POST | `/api/payments/create?paymentMethod=RAZORPAY` | Create a payment link for a booking (called by booking-service) |
| GET | `/api/payments/{paymentOrderId}` | Payment order by id |
| PATCH | `/api/payments/proceed?paymentId=..&paymentLinkId=..` | Verify a payment after redirect; publishes booking and notification events |

## Reviews (review)

| Method | Path | Description |
|---|---|---|
| GET | `/api/reviews/salon/{salonId}` | Reviews of a salon |
| POST | `/api/reviews/salon/{salonId}` | Add a review. Body: `{ reviewText, rating }` |
| PUT | `/api/reviews/{reviewId}` | Edit your review |
| DELETE | `/api/reviews/{reviewId}` | Delete your review |

## Notifications (notifications)

| Method | Path | Description |
|---|---|---|
| GET | `/api/notifications/user/{userId}` | Notifications of a user |
| GET | `/api/notifications/salon-owner/salon/{salonId}` | Notifications of a salon |
| PUT | `/api/notifications/{notificationId}/read` | Mark as read |
| POST | `/api/notifications` | Create a notification (internal) |

## Example

```bash
# Log in
TOKEN=$(curl -s -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"your-password"}' | jq -r .jwt)

# List salons
curl -s http://localhost:5000/api/salons -H "Authorization: Bearer $TOKEN"
```
