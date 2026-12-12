'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { ExpiryCalendarPanel } from '@/components/dashboard/ExpiryCalendarPanel';

export default function OwnerCalendarPage() {
  return (
    <DashboardShell
      role="OWNER"
      title="Contract Expiry Calendar"
      subtitle="Monitor upcoming contract renewals across your sites"
    >
      <ExpiryCalendarPanel />
    </DashboardShell>
  );
}
