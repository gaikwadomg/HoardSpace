'use client';

import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api';
import { formatINR } from '@/lib/utils';

export default function AdminReportsPage() {
  const [summary, setSummary] = useState<{
    kpis: Record<string, number>;
    geographicInventory: { city: string; count: number }[];
  } | null>(null);

  useEffect(() => {
    apiRequest<{ kpis: Record<string, number>; geographicInventory: { city: string; count: number }[] }>('/analytics/admin')
      .then(setSummary)
      .catch(() => setSummary(null));
  }, []);

  const exportCsv = () => {
    if (!summary) return;
    const rows = [
      ['Metric', 'Value'],
      ...Object.entries(summary.kpis).map(([k, v]) => [k, String(v)]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hoardspace-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      role="ADMIN"
      title="Business & Occupancy Reports"
      actions={
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900">Revenue &amp; Contract Metrics</h3>
          <div className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between border-b pb-2"><span>Total Revenue</span><strong className="tabular-nums">{formatINR(summary?.kpis?.totalRevenue ?? 0)}</strong></div>
            <div className="flex justify-between border-b pb-2"><span>Active Contracts</span><strong>{summary?.kpis?.activeContracts ?? 0}</strong></div>
            <div className="flex justify-between border-b pb-2"><span>Expiring (&lt;=90d)</span><strong>{summary?.kpis?.expiringContracts ?? 0}</strong></div>
            <div className="flex justify-between"><span>Confirmed Bookings</span><strong>{summary?.kpis?.confirmedBookings ?? 0}</strong></div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900">City Inventory Distribution</h3>
          <div className="mt-4 space-y-2.5 text-xs">
            {summary?.geographicInventory?.map((g) => (
              <div key={g.city} className="flex justify-between border-b pb-2">
                <span>{g.city}</span>
                <strong className="tabular-nums">{g.count} sites</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
