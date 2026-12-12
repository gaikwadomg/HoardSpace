# HoardSpace — Design System

## 1. Design Philosophy
HoardSpace combines the editorial clarity of a premium real estate marketplace, the operational precision of a modern SaaS CRM, and the spatial responsiveness of a location discovery app.

## 2. Color Palette

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | Application & dashboard off-white canvas |
| `--bg-surface` | `#FFFFFF` | Cards, tables, modals, elevated surfaces |
| `--bg-navy` | `#0F172A` | Primary sidebar, dark editorial contrast blocks |
| `--bg-navy-elevated` | `#1E293B` | Active sidebar item, hover states on dark surfaces |
| `--text-primary` | `#0F172A` | Primary headings & data values |
| `--text-secondary` | `#475569` | Body copy, table labels |
| `--text-muted` | `#64748B` | Supporting captions, timestamps |
| `--border-subtle` | `#E2E8F0` | 1px hairline card and table borders |
| `--brand-primary` | `#2563EB` | Primary CTAs, active tabs, map pins |
| `--brand-primary-hover` | `#1D4ED8` | Primary CTA hover |
| `--status-success` | `#10B981` | Available, Paid, Active, Approved |
| `--status-warning` | `#F59E0B` | Pending Approval, Expiring 60d/30d, Reserved |
| `--status-danger` | `#EF4444` | Overdue, Expired, Expiring <=7d, Rejected |

## 3. Typography
- **Primary Sans**: `Inter` (loaded via `next/font/google`)
- **Tabular Numbers**: `JetBrains Mono` / `tabular-nums` utility for all prices (`₹`), dimensions (`ft`), contract countdowns, and analytics KPIs.
- **Scale**:
  - Hero Headline: `clamp(2.25rem, 4vw, 3.5rem)`, weight `700`, tracking `-0.025em`
  - Section Heading: `1.875rem`, weight `700`, tracking `-0.02em`
  - Page Title (Dashboard): `1.5rem`, weight `600`
  - Card Title: `1rem`, weight `600`
  - Body: `0.9375rem` / `0.875rem`, weight `400`, line-height `1.6`

## 4. Layout, Radii & Elevation
- **Radius**: `12px` (`rounded-xl`) for cards/panels, `8px` (`rounded-lg`) for inputs/buttons, `9999px` (`rounded-full`) for status pills.
- **Shadows**: Soft atmospheric elevation (`0 1px 2px rgba(15,23,42,0.04), 0 4px 16px rgba(15,23,42,0.04)`).
- **Responsive Breakpoints**:
  - Mobile (`< 768px`): Single column, bottom sticky CTA on detail pages, map/list view toggle on `/explore`, collapsible mobile drawer + bottom nav on dashboards.
  - Tablet (`768px - 1023px`): Collapsible icon/drawer sidebar, 2-column card grids.
  - Desktop (`>= 1024px`): Fixed 260px navy sidebar for dashboards, 50/50 split map + listings on `/explore`.
