# HoardSpace — System Architecture

## 1. High-Level Overview

HoardSpace is a centralized Outdoor Hoarding Advertisement Management & Marketplace Platform connecting **Hoarding Owners**, **Advertisers**, and **Platform Administrators**.

```
+---------------------------+        HTTPS / REST        +------------------------------+
|  Next.js App Router UI    | <------------------------> |   Express TypeScript API     |
|  - Public Marketplace     |                            |   - Auth & RBAC Middleware   |
|  - MapLibre / Mapbox Map  |                            |   - Owner Isolation Guard    |
|  - Admin / Owner / Adv    |                            |   - Multer Secure Storage    |
+---------------------------+                            +------------------------------+
                                                                |                |
                                                                v                v
                                                     +----------------+   +--------------+
                                                     | PostgreSQL 16  |   |   Redis 7    |
                                                     |  + PostGIS 3.4 |   |   + BullMQ   |
                                                     +----------------+   +--------------+
                                                                                 |
                                                                                 v
                                                                          +--------------+
                                                                          | Resend Email |
                                                                          | + WhatsApp   |
                                                                          +--------------+
```

## 2. Core Architectural Pillars

### 2.1 Spatial Discovery (PostgreSQL + PostGIS)
- Every hoarding stores `latitude`, `longitude`, and a synchronized PostGIS `location_geog` (`geography(Point, 4326)`) column indexed with `GIST`.
- Spatial search endpoints support:
  - Bounding-box viewport queries (`ST_Intersects(location_geog, ST_MakeEnvelope(west, south, east, north, 4326)::geography)`).
  - Radius queries from any point/landmark/PIN (`ST_DWithin(location_geog, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, radiusMeters)`).
  - Distance sorting (`ST_Distance(...)`).

### 2.2 Dynamic Availability & Date-Overlap Prevention
- Hoarding availability is **never** a naive static flag alone. A hoarding is unavailable for `[campaignStart, campaignEnd]` if:
  1. `listingStatus != 'APPROVED'` or `availabilityStatus IN ('UNDER_MAINTENANCE', 'INACTIVE')`, OR
  2. Any **confirmed booking** (`status = 'CONFIRMED'`) overlaps `[campaignStart, campaignEnd]`, OR
  3. Any **active reservation** (`status = 'ACTIVE' AND expires_at > NOW()`) overlaps `[campaignStart, campaignEnd]`, OR
  4. Any **active/pending-renewal contract** (`status IN ('ACTIVE', 'RENEWAL_IN_PROGRESS')`) overlaps `[campaignStart, campaignEnd]`.
- Booking confirmation runs inside a `SERIALIZABLE` / row-locked Prisma transaction (`SELECT ... FOR UPDATE` on the hoarding row) so simultaneous booking requests cannot double-book overlapping dates.

### 2.3 Immutable Contract History & Renewal Chain
- Contracts are never overwritten.
- On renewal, a new `Contract` record is created with `previousContractId` pointing to the prior contract, and a `ContractRenewal` record links `oldContractId` -> `newContractId` with full negotiation status tracking.
- Contract expiry (`yearsRemaining`, `monthsRemaining`, `daysRemaining`, exact expiry date, and urgency bucket) is computed dynamically in `Asia/Kolkata` timezone, properly handling leap years (Feb 29) and month-end dates (e.g. Jan 31 -> Feb 28/29).

### 2.4 Automated Daily Scheduler & Idempotent Notifications (BullMQ + Redis + Resend)
- Repeatable BullMQ job runs daily at `08:00 Asia/Kolkata` (`cron: 0 8 * * *`).
- Reads configurable reminder intervals from `platform_settings.reminderDays` (default `[90, 60, 30, 7, 0, -1]`).
- For each matching contract, dispatches emails to **all 3 stakeholders**:
  1. Advertiser / Client
  2. Hoarding Owner
  3. Platform Administrator
- Duplicate emails are prevented at **both** the BullMQ job ID level and the PostgreSQL database level via a unique `notificationKey` constraint (`contractId:thresholdDays:recipientRole:recipientEmail:triggerDateIST`).
- Failed deliveries are captured in `email_logs` with `failureReason`, `retryCount`, and can be retried from the Admin Email Dashboard.
- Clean `WhatsAppProvider` and `RazorpayProvider` interfaces are implemented in `backend/src/integrations/` for zero-refactor Phase 2 activation.

### 2.5 Security & Data Isolation
- JWT access tokens (15m) + rotating refresh tokens (7d) with `bcryptjs` password hashing.
- Strict Role-Based Access Control (`ADMIN`, `OWNER`, `ADVERTISER`).
- Owner-level isolation: owners can only view/edit their own hoardings, contracts, bookings, enquiries, payments, and analytics.
- Contract PDFs and owner KYC documents are stored outside public web roots and served strictly via authenticated, role-verified download endpoints.
- Every state-changing admin/owner/contract/payment action writes an immutable record to `audit_logs`.
