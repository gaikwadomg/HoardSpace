'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { BookingsPanel } from '@/components/dashboard/BookingsPanel';

export default function OwnerBookingsPage() {
  return (
    <DashboardShell
      role="OWNER"
      title="Bookings & Reservations"
      subtitle="Review and confirm non-overlapping campaign bookings on your sites"
    >
      <BookingsPanel role="OWNER" />
    </DashboardShell>
  );
}
