'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { EnquiriesPanel } from '@/components/dashboard/EnquiriesPanel';

export default function AdminEnquiriesPage() {
  return (
    <DashboardShell
      role="ADMIN"
      title="Enquiries Pipeline"
      subtitle="Track, assign, and progress advertiser campaign enquiries"
    >
      <EnquiriesPanel canEditStatus />
    </DashboardShell>
  );
}
