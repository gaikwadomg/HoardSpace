# HoardSpace — Setup & Production Deployment Guide

## 1. Prerequisites
- Node.js `>= 20` & npm `>= 10`
- PostgreSQL `16` with `PostGIS 3.4` extension (or Docker Compose)
- Redis `7` (for BullMQ daily expiry scheduler)
- Optional API keys:
  - `RESEND_API_KEY` (for transactional emails)
  - `NEXT_PUBLIC_MAPBOX_TOKEN` (for Mapbox vector style; falls back seamlessly to Carto/OSM MapLibre tiles when blank)

## 2. Quick Start with Docker Compose
```bash
cp .env.example .env
docker compose up -d postgres redis
npm install
npm run prisma:generate
npx prisma db push --schema=database/schema/schema.prisma
npm run db:seed
npm run dev:backend
npm run dev:worker
npm run dev:frontend
```

## 3. Running Automated Tests
```bash
npm test
```

## 4. Development Database Seed
Running `npm run db:seed` populates sample Indian cities, hoardings, and development accounts (`isDemoData = true`) defined in `database/seed/seed.ts`. Review or customize `database/seed/seed.ts` before running in non-production environments, and never run demo seeds against production databases.
