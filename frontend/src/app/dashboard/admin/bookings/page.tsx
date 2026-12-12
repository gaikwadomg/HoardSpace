'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { BookingsPanel } from '@/components/dashboard/BookingsPanel';

export default function AdminBookingsPage() {
  return (
    <DashboardShell
      role="ADMIN"
      title="Bookings & Reservations"
      subtitle="Manage temporary holds, confirm non-overlapping bookings, and track history"
    >
      <BookingsPanel role="ADMIN" />
    </DashboardShell>
  );
}
