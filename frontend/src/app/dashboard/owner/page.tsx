'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  FileText,
  AlertTriangle,
  MessageSquare,
  IndianRupee,
  Plus,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card, KpiCard } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api';
import { formatINR } from '@/lib/utils';

interface OwnerAnalytics {
  kpis: {
    totalHoardings: number;
    availableHoardings: number;
    occupiedHoardings: number;
    activeContracts: number;
    expiringContracts: number;
    pendingEnquiries: number;
    monthlyRevenue: number;
    totalRevenue: number;
  };
}

export default function OwnerOverviewPage() {
  const [data, setData] = useState<OwnerAnalytics | null>(null);

  useEffect(() => {
    apiRequest<OwnerAnalytics>('/analytics/owner')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const k = data?.kpis;
  const chartData = [
    { name: 'Total', value: k?.totalHoardings ?? 0 },
    { name: 'Available', value: k?.availableHoardings ?? 0 },
    { name: 'Occupied', value: k?.occupiedHoardings ?? 0 },
    { name: 'Active Contracts', value: k?.activeContracts ?? 0 },
  ];

  return (
    <DashboardShell
      role="OWNER"
      title="Owner Portfolio Dashboard"
      subtitle="Isolated overview of your hoardings, active contracts, enquiries, and revenue"
      actions={
        <Link
          href="/dashboard/owner/hoardings/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Add Hoarding
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard label="Total Hoardings" value={k?.totalHoardings ?? 0} icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Available" value={k?.availableHoardings ?? 0} tone="success" icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Occupied" value={k?.occupiedHoardings ?? 0} icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Pending Enquiries" value={k?.pendingEnquiries ?? 0} tone="warning" icon={<MessageSquare className="h-5 w-5" />} />
        <KpiCard label="Active Contracts" value={k?.activeContracts ?? 0} icon={<FileText className="h-5 w-5" />} />
        <KpiCard label="Expiring Contracts" value={k?.expiringContracts ?? 0} tone="warning" icon={<AlertTriangle className="h-5 w-5" />} />
        <KpiCard label="Monthly Revenue" value={formatINR(k?.monthlyRevenue ?? 0)} tone="success" icon={<IndianRupee className="h-5 w-5" />} />
        <KpiCard label="Total Collected" value={formatINR(k?.totalRevenue ?? 0)} tone="success" icon={<IndianRupee className="h-5 w-5" />} />
      </div>

      <Card className="mt-6 p-6">
        <h3 className="text-sm font-bold text-slate-900">Portfolio Capacity Snapshot</h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </DashboardShell>
  );
}
