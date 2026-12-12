'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ENQUIRY_STATUSES } from '@hoardspace/shared';
import { apiRequest } from '@/lib/api';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatDateIST, formatINR } from '@/lib/utils';

interface EnquiryRecord {
  id: string;
  enquiryNumber: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  campaignStartDate: string;
  campaignEndDate: string;
  budget: number;
  requirements: string;
  status: string;
  hoarding: { hoardingCode: string; title: string; city: string; locality: string };
}

export function EnquiriesPanel({ canEditStatus }: { canEditStatus: boolean }) {
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<EnquiryRecord[]>('/enquiries');
      setEnquiries(data);
    } catch {
      setEnquiries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await apiRequest(`/enquiries/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast('Enquiry status updated', 'success');
      load();
    } catch (err) {
      showToast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  if (loading) {
    return <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />;
  }

  if (enquiries.length === 0) {
    return (
      <EmptyState
        title="No enquiries yet"
        description="Campaign enquiries submitted from the marketplace will appear here."
      />
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3.5">Enquiry ID / Client</th>
              <th className="px-4 py-3.5">Hoarding</th>
              <th className="px-4 py-3.5">Campaign Window</th>
              <th className="px-4 py-3.5">Budget</th>
              <th className="px-4 py-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {enquiries.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-4">
                  <div className="font-mono font-bold text-slate-900">{e.enquiryNumber}</div>
                  <div className="font-semibold text-slate-800">{e.company}</div>
                  <div className="text-[11px] text-slate-500">
                    {e.name} · {e.email} · {e.phone}
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="font-semibold text-slate-900">{e.hoarding.hoardingCode}</div>
                  <div className="max-w-[200px] truncate text-slate-600">{e.hoarding.title}</div>
                  <div className="mt-1 max-w-[240px] truncate text-[11px] text-slate-400">
                    {e.requirements}
                  </div>
                </td>
                <td className="px-4 py-4 tabular-nums">
                  {formatDateIST(e.campaignStartDate)} → {formatDateIST(e.campaignEndDate)}
                </td>
                <td className="px-4 py-4 font-bold text-slate-900 tabular-nums">
                  {formatINR(e.budget)}
                </td>
                <td className="px-4 py-4">
                  {canEditStatus ? (
                    <select
                      value={e.status}
                      onChange={(ev) => updateStatus(e.id, ev.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {ENQUIRY_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Badge tone={getStatusTone(e.status)}>{e.status.replace(/_/g, ' ')}</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
