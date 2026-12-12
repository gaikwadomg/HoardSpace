# HoardSpace — Route Structure & Role Permissions Matrix

## 1. Frontend Routes

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | 14-section marketplace homepage & hero search |
| `/explore` | Public | Split-screen interactive map + filterable inventory |
| `/hoardings/[id]` | Public | Full hoarding gallery, specs, map, calendar, reviews, enquiry |
| `/locations` | Public | City & corridor directory across India |
| `/how-it-works` | Public | End-to-end guide for Advertisers & Owners |
| `/list-your-hoarding` | Public | Owner onboarding value proposition & signup CTA |
| `/about` | Public | Platform vision & verification standards |
| `/contact` | Public | Support & enterprise sales inquiry |
| `/login` | Public | Email/password login + role-aware redirect |
| `/register` | Public | Register as Advertiser or Hoarding Owner |
| `/dashboard/admin` | `ADMIN` | Executive KPIs, revenue/occupancy trends, expirations |
| `/dashboard/admin/users` | `ADMIN` | User management & Owner KYC approvals |
| `/dashboard/admin/hoardings` | `ADMIN` | Inventory moderation, bulk status updates |
| `/dashboard/admin/contracts` | `ADMIN` | Contract creation, PDF vault, renewal workflow |
| `/dashboard/admin/contracts/calendar` | `ADMIN` | Expiry countdown buckets & monthly milestone calendar |
| `/dashboard/admin/enquiries` | `ADMIN` | Enquiry pipeline, assignment, status tracking |
| `/dashboard/admin/bookings` | `ADMIN` | Reservations, booking confirmation & cancellation |
| `/dashboard/admin/payments` | `ADMIN` | Payment ledger, manual entries & receipt uploads |
| `/dashboard/admin/notifications` | `ADMIN` | Email logs, retry failed emails, configurable intervals |
| `/dashboard/admin/reviews` | `ADMIN` | Review moderation |
| `/dashboard/admin/reports` | `ADMIN` | Revenue, occupancy & owner performance reports |
| `/dashboard/admin/settings` | `ADMIN` | Reminder schedule, timezone, reservation hold duration |
| `/dashboard/admin/audit-logs` | `ADMIN` | Immutable audit trail |
| `/dashboard/owner` | `OWNER` | Owner KPIs, revenue analytics, expiring contracts |
| `/dashboard/owner/hoardings` | `OWNER` | Manage own listings & add/edit hoardings |
| `/dashboard/owner/contracts` | `OWNER` | View own contracts, upload signed PDFs |
| `/dashboard/owner/calendar` | `OWNER` | Own contract expiry calendar |
| `/dashboard/owner/enquiries` | `OWNER` | Enquiries on owner's hoardings |
| `/dashboard/owner/bookings` | `OWNER` | Bookings & reservations on owner's hoardings |
| `/dashboard/owner/payments` | `OWNER` | Payment records for owner's hoardings |
| `/dashboard/owner/reviews` | `OWNER` | View & reply to verified reviews |
| `/dashboard/owner/profile` | `OWNER` | Business profile & KYC document upload |
| `/dashboard/advertiser` | `ADVERTISER` | Advertiser summary, active campaigns |
| `/dashboard/advertiser/enquiries` | `ADVERTISER` | Submitted enquiries & timeline |
| `/dashboard/advertiser/bookings` | `ADVERTISER` | Booking requests, confirmations & review submission |
| `/dashboard/advertiser/contracts` | `ADVERTISER` | Active & historical contracts + PDF download |
| `/dashboard/advertiser/saved` | `ADVERTISER` | Saved/favourite hoardings |

## 2. Role Permissions Matrix

| Resource / Action | Public | Advertiser | Hoarding Owner | Admin |
| :--- | :---: | :---: | :---: | :---: |
| Browse approved hoardings & map | Yes | Yes | Yes | Yes |
| Save favourite hoardings | No | Yes | Yes | Yes |
| Submit enquiry | Yes | Yes | No | Yes |
| Request booking / temp hold | No | Yes | No | Yes |
| Create / edit hoarding | No | No | Own only | All |
| Approve / reject hoarding | No | No | No | Yes |
| Approve / reject owner KYC | No | No | No | Yes |
| Create / renew / terminate contract | No | No | No | Yes |
| View contract & download PDF | No | Own contracts | Own hoardings | All |
| Upload signed contract PDF | No | No | Own hoardings | All |
| Record manual payments | No | No | No | Yes |
| Submit verified review | No | Completed booking | No | Yes |
| Reply to review | No | No | Own hoardings | Yes |
| Trigger/retry notifications & settings | No | No | No | Yes |
| View audit logs & full analytics | No | No | No | Yes |
