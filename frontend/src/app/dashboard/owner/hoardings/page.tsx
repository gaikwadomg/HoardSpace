'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { AVAILABILITY_STATUSES } from '@hoardspace/shared';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { formatINR } from '@/lib/utils';

interface OwnerHoardingRow {
  id: string;
  hoardingCode: string;
  title: string;
  city: string;
  locality: string;
  widthFt: number;
  heightFt: number;
  monthlyPrice: number;
  listingStatus: string;
  availabilityStatus: string;
}

export default function OwnerHoardingsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<OwnerHoardingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<OwnerHoardingRow[]>('/hoardings/manage');
      setItems(data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateAvailability = async (id: string, availabilityStatus: string) => {
    try {
      await apiRequest(`/hoardings/${id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ availabilityStatus }),
      });
      showToast('Availability updated', 'success');
      load();
    } catch (err) {
      showToast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell
      role="OWNER"
      title="My Hoardings"
      subtitle="Manage your advertising structures, pricing, and live availability"
      actions={
        <Link
          href="/dashboard/owner/hoardings/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> Add Hoarding
        </Link>
      }
    >
      {loading ? (
        <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No hoardings listed yet"
          description="Add your first outdoor billboard, unipole, or LED display with GPS coordinates."
          action={
            <Link
              href="/dashboard/owner/hoardings/new"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Add Your First Hoarding
            </Link>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Hoarding</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Size</th>
                  <th className="px-4 py-3.5">Monthly Rate</th>
                  <th className="px-4 py-3.5">Approval</th>
                  <th className="px-4 py-3.5">Availability Status</th>
                  <th className="px-4 py-3.5 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-4">
                      <div className="font-mono font-bold text-slate-900">{h.hoardingCode}</div>
                      <div className="font-semibold text-slate-800">{h.title}</div>
                    </td>
                    <td className="px-4 py-4">{h.locality}, {h.city}</td>
                    <td className="px-4 py-4 tabular-nums">{h.widthFt}×{h.heightFt} ft</td>
                    <td className="px-4 py-4 font-bold tabular-nums">{formatINR(h.monthlyPrice)}</td>
                    <td className="px-4 py-4"><Badge tone={getStatusTone(h.listingStatus)}>{h.listingStatus}</Badge></td>
                    <td className="px-4 py-4">
                      <select
                        value={h.availabilityStatus}
                        onChange={(e) => updateAvailability(h.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        {AVAILABILITY_STATUSES.map((st) => (
                          <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Link
                        href={`/dashboard/owner/hoardings/${h.id}/edit`}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </DashboardShell>
  );
}
