# HoardSpace — REST API Reference (`/api/v1`)

## Authentication (`/auth`)
- `POST /auth/register` — Register as Advertiser or Hoarding Owner
- `POST /auth/login` — Authenticate and receive JWT access + refresh tokens
- `POST /auth/refresh` — Rotate refresh token
- `POST /auth/logout` — Revoke refresh token
- `GET /auth/me` — Current authenticated user profile
- `PATCH /auth/profile` — Update user / owner / advertiser profile & KYC docs
- `GET /auth/users` — `[ADMIN]` List all users & owner verification statuses
- `PATCH /auth/users/:id/approval` — `[ADMIN]` Approve or reject hoarding owner

## Hoardings (`/hoardings`)
- `GET /hoardings` — Public search with PostGIS bbox/radius, city, locality, PIN, landmark, type, price, dimensions, lighting, owner rating, and `startDate`/`endDate` real availability check
- `GET /hoardings/manage` — `[ADMIN, OWNER]` Inventory table (isolated to owner for `OWNER`)
- `GET /hoardings/:id` — Detailed hoarding view + images + reviews + booked date ranges
- `POST /hoardings` — `[ADMIN, OWNER]` Create hoarding listing
- `PATCH /hoardings/:id` — `[ADMIN, OWNER]` Update own hoarding
- `DELETE /hoardings/:id` — `[ADMIN, OWNER]` Soft delete own hoarding
- `PATCH /hoardings/:id/approval` — `[ADMIN]` Approve / reject listing
- `PATCH /hoardings/:id/availability` — `[ADMIN, OWNER]` Update availability status
- `POST /hoardings/bulk` — `[ADMIN]` Bulk approve/reject/archive listings
- `POST /hoardings/:id/images` — `[ADMIN, OWNER]` Upload hoarding photographs
- `POST /hoardings/:id/save` — `[AUTH]` Toggle saved/favourite hoarding

## Contracts (`/contracts`)
- `GET /contracts` — `[ADMIN, OWNER, ADVERTISER]` Role-scoped contracts with dynamic expiry countdown
- `GET /contracts/calendar` — `[ADMIN, OWNER]` Start dates, end dates & renewal milestones
- `GET /contracts/:id` — `[ADMIN, OWNER, ADVERTISER]` Full contract detail + renewal chain
- `POST /contracts` — `[ADMIN]` Create contract & link hoarding/advertiser
- `PATCH /contracts/:id` — `[ADMIN]` Update contract metadata
- `POST /contracts/:id/documents` — `[ADMIN, OWNER]` Upload signed contract PDF
- `GET /contracts/:id/documents/:docId/download` — `[ADMIN, OWNER, ADVERTISER]` Authenticated PDF download
- `POST /contracts/:id/renew` — `[ADMIN]` Initiate or complete contract renewal (creates linked new contract; preserves history)
- `POST /contracts/:id/terminate` — `[ADMIN]` Terminate active contract

## Enquiries (`/enquiries`)
- `POST /enquiries` — Public/Advertiser create enquiry (`ENQ-YYYY-XXXX`)
- `GET /enquiries` — `[ADMIN, OWNER, ADVERTISER]` Scoped enquiries
- `PATCH /enquiries/:id/status` — `[ADMIN, OWNER]` Update status / assign handler

## Bookings & Reservations (`/bookings`)
- `POST /bookings/reserve` — `[ADVERTISER, ADMIN]` Create temporary reservation hold
- `POST /bookings` — `[ADVERTISER, ADMIN]` Request booking (checks date overlaps)
- `GET /bookings` — `[ADMIN, OWNER, ADVERTISER]` Scoped bookings & reservations
- `PATCH /bookings/:id/confirm` — `[ADMIN, OWNER]` Transactional confirmation with date-conflict lock
- `PATCH /bookings/:id/cancel` — `[ADMIN, OWNER, ADVERTISER]` Cancel booking/hold

## Payments (`/payments`)
- `GET /payments` — `[ADMIN, OWNER, ADVERTISER]` Scoped payment ledger
- `POST /payments` — `[ADMIN]` Record manual payment + receipt upload
- `PATCH /payments/:id` — `[ADMIN]` Update payment status

## Reviews (`/reviews`)
- `GET /reviews/hoarding/:hoardingId` — Public approved reviews
- `GET /reviews` — `[ADMIN, OWNER]` Manage/reply to reviews
- `POST /reviews` — `[ADVERTISER]` Submit verified review (requires completed booking)
- `PATCH /reviews/:id/reply` — `[OWNER, ADMIN]` Owner response
- `PATCH /reviews/:id/moderate` — `[ADMIN]` Approve/hide review

## Notifications & Settings (`/notifications`, `/settings`)
- `GET /notifications/emails` — `[ADMIN]` Email logs with delivery/failure/retry state
- `POST /notifications/emails/:id/retry` — `[ADMIN]` Retry failed email
- `POST /notifications/run-expiry-check` — `[ADMIN]` Manually trigger daily expiry check
- `GET /notifications/in-app` — `[AUTH]` User's in-app notifications
- `GET /settings` & `PATCH /settings` — `[ADMIN]` Configurable reminder days, timezone, hold minutes

## Analytics & Audit (`/analytics`)
- `GET /analytics/admin` — `[ADMIN]` All KPIs, revenue trends, occupancy trends, owner performance
- `GET /analytics/owner` — `[OWNER]` Owner KPIs & revenue analytics
- `GET /analytics/advertiser` — `[ADVERTISER]` Advertiser summary
- `GET /analytics/audit-logs` — `[ADMIN]` Immutable audit logs
