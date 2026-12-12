# HoardSpace — Outdoor Hoarding Advertisement Management & Marketplace Platform

HoardSpace is a full-stack SaaS marketplace and operations platform connecting **Hoarding Owners**, **Advertisers**, and **Platform Administrators** across India. It unifies PostGIS-powered interactive map discovery, conflict-free campaign bookings, immutable contract renewal chains, and automated daily expiry reminders in `Asia/Kolkata` (IST).

---

## Key Capabilities

### 1. Public Marketplace & Spatial Discovery
- **14-Section Editorial Homepage**: Hero campaign search, popular Indian cities, featured & recently added hoardings, format explorer, live map preview, verified owner trust section, testimonials, FAQ accordion, and enterprise CTA.
- **Interactive Map Discovery (`/explore`)**: Split-screen MapLibre / Mapbox GL map synchronized with listing cards, custom price pins, popup previews, **Search this map area** viewport filtering, and **PostGIS radius (`5–50 km`)** search.
- **Dynamic Availability Engine**: Evaluates campaign start/end dates against active contracts, confirmed bookings, and non-expired reservation holds so occupied sites remain bookable for future non-overlapping dates.
- **Hoarding Detail Page (`/hoardings/[id]`)**: Multi-image gallery, dimensions, lighting, traffic visibility, municipal permits, availability calendar, verified reviews, 48-hour temporary reservation hold, booking request, and sticky mobile enquiry bar.

### 2. Role-Based Workspaces
- **Administrator (`/dashboard/admin`)**: 11 executive KPI cards, Recharts revenue & city inventory charts, user & owner KYC approvals, inventory moderation with bulk actions, contract creation & signed PDF vault, multi-stage renewal workflow (`NOT_STARTED` → `RENEWED`), expiry countdown calendar, enquiry pipeline, booking confirmation, manual payment ledger, email delivery dashboard with retry, review moderation, CSV reports, configurable reminder settings, and security audit logs.
- **Hoarding Owner (`/dashboard/owner`)**: Strictly isolated owner portfolio dashboard, add/edit hoardings with GPS coordinates & multi-image upload, availability toggle, signed contract PDF uploads, expiry calendar, enquiries, bookings, payments, review replies, and KYC profile.
- **Advertiser (`/dashboard/advertiser`)**: Campaign overview, enquiry status tracking, bookings & temporary holds, active/previous contract downloads, saved hoardings, and verified review submission on completed campaigns.

### 3. Automated Contract Monitoring & Notifications
- **BullMQ + Redis Daily Scheduler** (`0 8 * * *` `Asia/Kolkata`): Checks active contracts against configurable intervals (default: `90, 60, 30, 7, 0` days before expiry and overdue `-1`).
- **3-Recipient Dispatch via Resend**: Notifies the **Advertiser**, **Hoarding Owner**, and **Administrator** simultaneously with branded HTML email templates.
- **Idempotency**: Database-level unique `notificationKey` prevents duplicate emails on retries or repeated sweeps.
- **Phase-2 Adapters Ready**: Clean interfaces for **WhatsApp Business Cloud API** and **Razorpay** payments.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts 3, MapLibre GL / Mapbox, Lucide Icons |
| **Backend** | Node.js 20+, Express, TypeScript, Zod, JWT (Access + Refresh), Multer, Helmet, Rate Limiter |
| **Database** | PostgreSQL 16 + PostGIS 3.4 + Prisma ORM (18 relational models + `GIST` spatial index) |
| **Queue & Email** | BullMQ + Redis 7 + Resend |
| **Testing** | Vitest + Supertest |

---

## Monorepo Structure

```text
hoardspace-platform/
├── frontend/              # Next.js App Router web app & role dashboards
├── backend/               # Express REST API, BullMQ jobs & Resend/WhatsApp/Razorpay integrations
├── database/
│   ├── schema/            # Prisma schema (18 tables + PostGIS geography column)
│   ├── migrations/        # PostGIS extension, trigger & GIST spatial index SQL
│   └── seed/              # Development-only database seed script
├── shared/                # Shared TS types, constants, Zod schemas, INR/IST & expiry/overlap utils
├── documentation/         # Architecture, Design System, RBAC matrix, API Reference, Setup Guide
├── docker-compose.yml     # Full multi-container stack (PostGIS, Redis, API, Worker, Frontend)
└── .env.example           # Environment variable template
```

---

## Local Development Setup

### Prerequisites
- Node.js `>= 20` and npm `>= 10`
- Docker Desktop (recommended for PostgreSQL + PostGIS + Redis), or hosted PostgreSQL/PostGIS & Redis URLs

### 1. Install Dependencies & Generate Prisma Client
```bash
git clone <your-repo-url>
cd hoardspace-platform
cp .env.example .env
npm install
npm run prisma:generate
```

### 2. Start PostgreSQL (PostGIS) & Redis
```bash
docker compose up -d postgres redis
```

### 3. Push Schema, Apply PostGIS Trigger & Seed (Dev Only)
```bash
npx prisma db push --schema=database/schema/schema.prisma
# Apply database/migrations/0001_init_postgis/migration.sql to your Postgres database:
psql "$DATABASE_URL" -f database/migrations/0001_init_postgis/migration.sql
# Optional development seed:
npm run db:seed
```

### 4. Run Services Locally
Open three terminals (or run via root scripts):
```bash
npm run dev:backend   # Express API on http://localhost:4000
npm run dev:worker    # BullMQ daily expiry scheduler
npm run dev:frontend  # Next.js app on http://localhost:3000
```

### 5. Build & Test Verification
```bash
npm run build
npm test
```

---

## Hosting HoardSpace as a Live Production Website

You can deploy HoardSpace either as a **Managed Cloud Stack (recommended for fast scaling)** or via **Docker Compose on a Linux VPS**.

### Option A: Managed Cloud Hosting (Vercel + Railway/Render + Neon/Supabase + Upstash)

#### Step 1: Provision PostgreSQL with PostGIS
1. Create a PostgreSQL 16 project on **Supabase**, **Neon**, or **AWS RDS**.
2. Enable the PostGIS extension in SQL Editor:
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
3. Run the schema push and PostGIS spatial migration from your local machine pointing at the production `DATABASE_URL`:
   ```bash
   DATABASE_URL="postgresql://..." npx prisma db push --schema=database/schema/schema.prisma
   psql "postgresql://..." -f database/migrations/0001_init_postgis/migration.sql
   ```

#### Step 2: Provision Redis
1. Create a serverless or dedicated Redis instance on **Upstash** or **Railway**.
2. Copy the `rediss://` / `redis://` connection URL as `REDIS_URL`.

#### Step 3: Configure Transactional Email & Maps
1. **Resend**: Create an API key at [resend.com](https://resend.com), verify your sending domain (e.g. `alerts@yourdomain.com`), and set `RESEND_API_KEY` and `EMAIL_FROM`.
2. **Maps (Optional)**: Create a public token at [mapbox.com](https://www.mapbox.com) for `NEXT_PUBLIC_MAPBOX_TOKEN` (if left blank, the map automatically uses Carto/OpenStreetMap MapLibre tiles).

#### Step 4: Deploy Backend API & BullMQ Worker (Railway / Render / Fly.io)
Deploy **two services** from the same repository using `backend/Dockerfile`:
1. **API Web Service**:
   - Build: `backend/Dockerfile`
   - Start command: `node backend/dist/server.js`
   - Port: `4000`
   - Env vars: `NODE_ENV=production`, `APP_TIMEZONE=Asia/Kolkata`, `DATABASE_URL`, `REDIS_URL`, `CORS_ORIGIN=https://yourdomain.com`, `JWT_ACCESS_SECRET` (64-char random hex), `JWT_REFRESH_SECRET` (64-char random hex), `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_ALERT_EMAIL`, `STORAGE_DRIVER=local` (attach a persistent volume at `/app/storage/uploads` for signed contract PDFs and KYC docs).
2. **Background Scheduler Worker**:
   - Build: `backend/Dockerfile`
   - Start command: `node backend/dist/jobs/workerEntry.js`
   - Env vars: Same `DATABASE_URL`, `REDIS_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_ALERT_EMAIL`, `APP_TIMEZONE=Asia/Kolkata`.

#### Step 5: Deploy Frontend (Vercel)
1. Import the repository into **Vercel** and set the Root Directory to `frontend` (or build from repo root with workspace install).
   - Recommended Vercel settings for monorepo:
     - **Root Directory**: `.` (monorepo root)
     - **Install Command**: `npm install`
     - **Build Command**: `npm --workspace=shared run build && npm --workspace=frontend run build`
     - **Output Directory**: `frontend/.next`
2. Set Environment Variables on Vercel:
   - `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1`
   - `NEXT_PUBLIC_MAPBOX_TOKEN=<your_mapbox_token_optional>`
   - `NEXT_PUBLIC_APP_NAME=HoardSpace`
3. Attach your custom domain (e.g., `hoardspace.in` and `api.hoardspace.in`) and verify HTTPS certificates are active.

---

### Option B: Self-Hosted VPS Deployment (Ubuntu + Docker Compose + Nginx + SSL)

1. **Provision a VPS** (e.g., DigitalOcean, AWS EC2, Hetzner — minimum 2 vCPU / 4 GB RAM) with Docker & Docker Compose installed.
2. **Clone & Configure `.env`**:
   ```bash
   git clone <your-repo-url> /opt/hoardspace
   cd /opt/hoardspace
   cp .env.example .env
   nano .env
   ```
   Update `CORS_ORIGIN=https://yourdomain.com`, `NEXT_PUBLIC_API_URL=https://yourdomain.com/api/v1`, strong `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`, Postgres password, and `RESEND_API_KEY`.
3. **Launch All 5 Containers**:
   ```bash
   docker compose up -d --build
   ```
4. **Initialize Database & PostGIS**:
   ```bash
   docker compose exec backend npx prisma db push --schema=database/schema/schema.prisma
   docker compose exec -T postgres psql -U hoardspace -d hoardspace < database/migrations/0001_init_postgis/migration.sql
   ```
5. **Configure Nginx Reverse Proxy + Let's Encrypt SSL**:
   Proxy `/` → `localhost:3000` and `/api/` + `/uploads/` → `localhost:4000`, then run Certbot:
   ```bash
   sudo apt install -y nginx certbot python3-certbot-nginx
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

---

### Production Security Checklist
- Generate strong 64-character random secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (`openssl rand -hex 32`).
- Never run `npm run db:seed` on a live production database; create your production Admin account via a secure one-time script or direct database insert.
- Mount persistent volume storage for `UPLOAD_DIR` (`storage/uploads/`) and back up PostgreSQL daily.
- Restrict `CORS_ORIGIN` strictly to your production domain(s).

---

## Documentation
- [System Architecture](documentation/architecture/SYSTEM_ARCHITECTURE.md)
- [Design System](documentation/architecture/DESIGN_SYSTEM.md)
- [Routes & Permissions Matrix](documentation/architecture/ROUTES_AND_PERMISSIONS.md)
- [REST API Reference](documentation/API/API_REFERENCE.md)
- [Setup Guide](documentation/setup/SETUP_GUIDE.md)
