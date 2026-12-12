'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { ContractsPanel } from '@/components/dashboard/ContractsPanel';

export default function AdvertiserContractsPage() {
  return (
    <DashboardShell
      role="ADVERTISER"
      title="Active & Previous Contracts"
      subtitle="Download signed contract PDFs and monitor upcoming expiry dates"
    >
      <ContractsPanel role="ADVERTISER" />
    </DashboardShell>
  );
}
