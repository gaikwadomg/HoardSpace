'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageSquare, CalendarCheck, FileText, Heart, Search } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { KpiCard } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api';

interface AdvAnalytics {
  kpis: {
    enquiriesCount: number;
    bookingsCount: number;
    activeContractsCount: number;
    previousContractsCount: number;
    savedCount: number;
  };
}

export default function AdvertiserOverviewPage() {
  const [data, setData] = useState<AdvAnalytics | null>(null);

  useEffect(() => {
    apiRequest<AdvAnalytics>('/analytics/advertiser')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const k = data?.kpis;

  return (
    <DashboardShell
      role="ADVERTISER"
      title="Advertiser Campaign Workspace"
      subtitle="Track enquiries, active contracts, booking history, and saved hoarding locations"
      actions={
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Search className="h-3.5 w-3.5" /> Explore Map
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard label="My Enquiries" value={k?.enquiriesCount ?? 0} icon={<MessageSquare className="h-5 w-5" />} />
        <KpiCard label="My Bookings" value={k?.bookingsCount ?? 0} icon={<CalendarCheck className="h-5 w-5" />} />
        <KpiCard label="Active Contracts" value={k?.activeContractsCount ?? 0} tone="success" icon={<FileText className="h-5 w-5" />} />
        <KpiCard label="Previous Contracts" value={k?.previousContractsCount ?? 0} icon={<FileText className="h-5 w-5" />} />
        <KpiCard label="Saved Hoardings" value={k?.savedCount ?? 0} tone="warning" icon={<Heart className="h-5 w-5" />} />
      </div>
    </DashboardShell>
  );
}
