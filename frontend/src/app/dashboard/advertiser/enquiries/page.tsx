'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { EnquiriesPanel } from '@/components/dashboard/EnquiriesPanel';

export default function AdvertiserEnquiriesPage() {
  return (
    <DashboardShell role="ADVERTISER" title="My Enquiries" subtitle="Track responses and quotations">
      <EnquiriesPanel canEditStatus={false} />
    </DashboardShell>
  );
}
