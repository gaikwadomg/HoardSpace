'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { EnquiriesPanel } from '@/components/dashboard/EnquiriesPanel';

export default function OwnerEnquiriesPage() {
  return (
    <DashboardShell
      role="OWNER"
      title="Incoming Enquiries"
      subtitle="Respond to advertiser enquiries for your hoarding inventory"
    >
      <EnquiriesPanel canEditStatus />
    </DashboardShell>
  );
}
