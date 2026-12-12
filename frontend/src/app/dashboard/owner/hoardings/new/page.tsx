'use client';

import { DashboardShell } from '@/components/layout/DashboardShell';
import { HoardingForm } from '@/components/dashboard/HoardingForm';

export default function OwnerAddHoardingPage() {
  return (
    <DashboardShell
      role="OWNER"
      title="Add New Hoarding"
      subtitle="Submit location, GPS coordinates, dimensions, municipal permits, and site photos"
    >
      <HoardingForm redirectTo="/dashboard/owner/hoardings" />
    </DashboardShell>
  );
}
