'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { ContractsPanel } from '@/components/dashboard/ContractsPanel';

export default function OwnerContractsPage() {
  return (
    <DashboardShell
      role="OWNER"
      title="My Contracts"
      subtitle="Track active agreements, upload signed PDFs, and monitor expiry countdowns"
    >
      <ContractsPanel role="OWNER" />
    </DashboardShell>
  );
}
