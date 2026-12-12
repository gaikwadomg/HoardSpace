'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { PaymentsPanel } from '@/components/dashboard/PaymentsPanel';

export default function OwnerPaymentsPage() {
  return (
    <DashboardShell
      role="OWNER"
      title="Payment Records"
      subtitle="View contract receipts and payment settlement statuses"
    >
      <PaymentsPanel canRecord={false} />
    </DashboardShell>
  );
}
