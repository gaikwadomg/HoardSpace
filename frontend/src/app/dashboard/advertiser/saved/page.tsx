'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { HoardingCard } from '@/components/marketplace/HoardingCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import type { HoardingItem } from '@/types/marketplace';

export default function AdvertiserSavedPage() {
  const [saved, setSaved] = useState<HoardingItem[]>([]);

  useEffect(() => {
    apiRequest<HoardingItem[]>('/hoardings/saved')
      .then(setSaved)
      .catch(() => setSaved([]));
  }, []);

  return (
    <DashboardShell role="ADVERTISER" title="Saved Hoardings" subtitle="Your shortlisted advertising spaces">
      {saved.length === 0 ? (
        <EmptyState
          title="No saved hoardings yet"
          description="Explore the interactive map and click Save Hoarding on any site to shortlist it here."
          action={
            <Link href="/explore" className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white">
              Explore Marketplace
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {saved.map((h) => (
            <HoardingCard key={h.id} hoarding={h} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
