'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, X, Search } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { formatINR } from '@/lib/utils';

interface ManageHoarding {
  id: string;
  hoardingCode: string;
  title: string;
  city: string;
  locality: string;
  hoardingType: string;
  widthFt: number;
  heightFt: number;
  monthlyPrice: number;
  listingStatus: string;
  availabilityStatus: string;
  owner: { fullName: string; ownerProfile?: { companyName: string } | null };
}

export default function AdminHoardingsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<ManageHoarding[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const q = search ? `?search=${encodeURIComponent(search)}` : '';
      const data = await apiRequest<ManageHoarding[]>(`/hoardings/manage${q}`);
      setItems(data);
    } catch {
      setItems([]);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleBulk = async (action: 'APPROVE' | 'REJECT' | 'DEACTIVATE') => {
    if (selected.length === 0) return;
    try {
      await apiRequest('/hoardings/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: selected, action }),
      });
      showToast(`Bulk ${action.toLowerCase()} completed`, 'success');
      setSelected([]);
      load();
    } catch (err) {
      showToast('Bulk operation failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleSingleApproval = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await apiRequest(`/hoardings/${id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      showToast(`Listing ${decision.toLowerCase()}`, 'success');
      load();
    } catch (err) {
      showToast('Failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell
      role="ADMIN"
      title="Hoarding Inventory Management"
      subtitle="Search, filter, moderate, and perform bulk operations across all outdoor media"
    >
      <Card className="mb-5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 w-full sm:w-80">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, title, city, locality..."
              className="w-full text-xs focus:outline-none"
            />
          </div>

          {selected.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">{selected.length} selected</span>
              <button type="button" onClick={() => handleBulk('APPROVE')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Bulk Approve</button>
              <button type="button" onClick={() => handleBulk('REJECT')} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">Bulk Reject</button>
              <button type="button" onClick={() => handleBulk('DEACTIVATE')} className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white">Deactivate</button>
            </div>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={items.length > 0 && selected.length === items.length}
                    onChange={(e) => setSelected(e.target.checked ? items.map((i) => i.id) : [])}
                  />
                </th>
                <th className="px-4 py-3.5">Code / Title</th>
                <th className="px-4 py-3.5">Owner</th>
                <th className="px-4 py-3.5">Specs</th>
                <th className="px-4 py-3.5">Monthly Rate</th>
                <th className="px-4 py-3.5">Approval</th>
                <th className="px-4 py-3.5">Availability</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={selected.includes(h.id)}
                      onChange={(e) =>
                        setSelected((prev) =>
                          e.target.checked ? [...prev, h.id] : prev.filter((id) => id !== h.id)
                        )
                      }
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-mono font-bold text-slate-900">{h.hoardingCode}</div>
                    <div className="font-medium text-slate-800">{h.title}</div>
                    <div className="text-[11px] text-slate-400">{h.locality}, {h.city}</div>
                  </td>
                  <td className="px-4 py-3.5">{h.owner.ownerProfile?.companyName || h.owner.fullName}</td>
                  <td className="px-4 py-3.5 tabular-nums">{h.widthFt}×{h.heightFt} ft · {h.hoardingType}</td>
                  <td className="px-4 py-3.5 font-bold tabular-nums">{formatINR(h.monthlyPrice)}</td>
                  <td className="px-4 py-3.5"><Badge tone={getStatusTone(h.listingStatus)}>{h.listingStatus}</Badge></td>
                  <td className="px-4 py-3.5"><Badge tone={getStatusTone(h.availabilityStatus)}>{h.availabilityStatus}</Badge></td>
                  <td className="px-4 py-3.5 text-right space-x-1.5">
                    {h.listingStatus !== 'APPROVED' && (
                      <button type="button" onClick={() => handleSingleApproval(h.id, 'APPROVED')} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"><Check className="h-3 w-3" /> Approve</button>
                    )}
                    {h.listingStatus !== 'REJECTED' && (
                      <button type="button" onClick={() => handleSingleApproval(h.id, 'REJECTED')} className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600"><X className="h-3 w-3" /> Reject</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </DashboardShell>
  );
}
