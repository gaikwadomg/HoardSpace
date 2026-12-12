'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { PaymentsPanel } from '@/components/dashboard/PaymentsPanel';

export default function AdminPaymentsPage() {
  return (
    <DashboardShell
      role="ADMIN"
      title="Payments & Collections"
      subtitle="Record manual payments, track pending dues, and inspect contract receipts"
    >
      <PaymentsPanel canRecord />
    </DashboardShell>
  );
}
