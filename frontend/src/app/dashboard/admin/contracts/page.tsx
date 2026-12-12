'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { ContractsPanel } from '@/components/dashboard/ContractsPanel';

export default function AdminContractsPage() {
  return (
    <DashboardShell
      role="ADMIN"
      title="Contract Lifecycle & Renewals"
      subtitle="Create agreements, manage signed PDFs, monitor dynamic expiry countdowns, and execute renewals"
    >
      <ContractsPanel role="ADMIN" />
    </DashboardShell>
  );
}
