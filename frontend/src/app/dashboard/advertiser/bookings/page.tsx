'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { BookingsPanel } from '@/components/dashboard/BookingsPanel';

export default function AdvertiserBookingsPage() {
  return (
    <DashboardShell
      role="ADVERTISER"
      title="My Bookings & Reservations"
      subtitle="Track campaign reservations, confirmed slots, and submit verified reviews"
    >
      <BookingsPanel role="ADVERTISER" />
    </DashboardShell>
  );
}
