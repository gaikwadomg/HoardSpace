'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { ExpiryCalendarPanel } from '@/components/dashboard/ExpiryCalendarPanel';

export default function AdminContractCalendarPage() {
  return (
    <DashboardShell
      role="ADMIN"
      title="Contract Expiry Calendar"
      subtitle="Monthly milestone schedule of contract start dates, expirations, and renewal windows"
    >
      <ExpiryCalendarPanel />
    </DashboardShell>
  );
}
