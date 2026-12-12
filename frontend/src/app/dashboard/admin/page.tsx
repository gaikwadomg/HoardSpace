'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  FileText,
  Users,
  IndianRupee,
  AlertTriangle,
  MessageSquare,
  CalendarCheck,
  Check,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card, KpiCard } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { formatDateIST, formatINR } from '@/lib/utils';

interface AdminAnalytics {
  kpis: {
    totalHoardings: number;
    availableHoardings: number;
    occupiedHoardings: number;
    totalOwners: number;
    totalAdvertisers: number;
    activeContracts: number;
    expiringContracts: number;
    expiredContracts: number;
    totalEnquiries: number;
    confirmedBookings: number;
    totalRevenue: number;
  };
  pendingOwners: { id: string; userId: string; companyName: string; user: { fullName: string; email: string } }[];
  pendingHoardings: { id: string; hoardingCode: string; title: string; city: string }[];
  upcomingExpirations: {
    id: string;
    contractNumber: string;
    clientCompanyName: string;
    hoarding: { hoardingCode: string; city: string };
    endDate: string;
    expiry: { label: string; bucket: string };
  }[];
  recentEnquiries: { id: string; enquiryNumber: string; company: string; status: string; hoarding: { hoardingCode: string } }[];
  geographicInventory: { city: string; count: number }[];
}

const TREND_SAMPLE = [
  { month: 'Jul', revenue: 1850000, occupancy: 72 },
  { month: 'Aug', revenue: 2100000, occupancy: 76 },
  { month: 'Sep', revenue: 2350000, occupancy: 79 },
  { month: 'Oct', revenue: 2950000, occupancy: 84 },
  { month: 'Nov', revenue: 3200000, occupancy: 88 },
  { month: 'Dec', revenue: 3420000, occupancy: 91 },
];

export default function AdminOverviewPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [dateFilter, setDateFilter] = useState({ startDate: '', endDate: '' });

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (dateFilter.startDate) params.set('startDate', dateFilter.startDate);
      if (dateFilter.endDate) params.set('endDate', dateFilter.endDate);
      const res = await apiRequest<AdminAnalytics>(`/analytics/admin?${params.toString()}`);
      setData(res);
    } catch {
      setData(null);
    }
  }, [dateFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApproveOwner = async (userId: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await apiRequest(`/auth/users/${userId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      showToast(`Owner ${decision.toLowerCase()}`, 'success');
      load();
    } catch (err) {
      showToast('Action failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleApproveHoarding = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await apiRequest(`/hoardings/${id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      showToast(`Hoarding ${decision.toLowerCase()}`, 'success');
      load();
    } catch (err) {
      showToast('Action failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const kpis = data?.kpis;

  return (
    <DashboardShell
      role="ADMIN"
      title="Executive Operations Overview"
      subtitle="Platform-wide inventory, contracts, revenue, and renewal pipeline"
      actions={
        <div className="hidden items-center gap-2 lg:flex">
          <input
            type="date"
            value={dateFilter.startDate}
            onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
          <input
            type="date"
            value={dateFilter.endDate}
            onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
          />
        </div>
      }
    >
      {/* 11 Required KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <KpiCard label="Total Hoardings" value={kpis?.totalHoardings ?? 0} icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Available Sites" value={kpis?.availableHoardings ?? 0} tone="success" icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Occupied Sites" value={kpis?.occupiedHoardings ?? 0} icon={<MapPin className="h-5 w-5" />} />
        <KpiCard label="Total Revenue" value={formatINR(kpis?.totalRevenue ?? 0)} tone="success" icon={<IndianRupee className="h-5 w-5" />} />
        <KpiCard label="Active Contracts" value={kpis?.activeContracts ?? 0} icon={<FileText className="h-5 w-5" />} />
        <KpiCard label="Expiring (<=90d)" value={kpis?.expiringContracts ?? 0} tone="warning" icon={<AlertTriangle className="h-5 w-5" />} />
        <KpiCard label="Expired Contracts" value={kpis?.expiredContracts ?? 0} tone="danger" icon={<AlertTriangle className="h-5 w-5" />} />
        <KpiCard label="Total Owners" value={kpis?.totalOwners ?? 0} icon={<Users className="h-5 w-5" />} />
        <KpiCard label="Total Advertisers" value={kpis?.totalAdvertisers ?? 0} icon={<Users className="h-5 w-5" />} />
        <KpiCard label="Total Enquiries" value={kpis?.totalEnquiries ?? 0} icon={<MessageSquare className="h-5 w-5" />} />
        <KpiCard label="Confirmed Bookings" value={kpis?.confirmedBookings ?? 0} tone="success" icon={<CalendarCheck className="h-5 w-5" />} />
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <h3 className="text-sm font-bold text-slate-900">Revenue &amp; Occupancy Trend (INR)</h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TREND_SAMPLE}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#2563EB" fill="url(#revGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h3 className="text-sm font-bold text-slate-900">Geographic Inventory by City</h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.geographicInventory ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="city" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F172A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Action Queues: Upcoming Expirations & Pending Approvals */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Upcoming Contract Expirations</h3>
            <Link href="/dashboard/admin/contracts" className="text-xs font-semibold text-blue-600">
              Manage all
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {data?.upcomingExpirations && data.upcomingExpirations.length > 0 ? (
              data.upcomingExpirations.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-mono font-bold text-slate-900">{c.contractNumber}</p>
                    <p className="text-slate-600">{c.clientCompanyName} · {c.hoarding.hoardingCode}</p>
                  </div>
                  <div className="text-right">
                    <Badge tone={getStatusTone(c.expiry.bucket)}>{c.expiry.label}</Badge>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDateIST(c.endDate)}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No contracts expiring within 90 days.</p>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900">Pending Approvals</h3>
          <div className="mt-4 space-y-3">
            {data?.pendingOwners?.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-slate-900">Owner KYC: {o.companyName}</span>
                  <p className="text-slate-500">{o.user.fullName} ({o.user.email})</p>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => handleApproveOwner(o.userId, 'APPROVED')} className="rounded bg-emerald-600 p-1.5 text-white"><Check className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => handleApproveOwner(o.userId, 'REJECTED')} className="rounded bg-red-600 p-1.5 text-white"><X className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
            {data?.pendingHoardings?.map((h) => (
              <div key={h.id} className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-slate-900">Listing: {h.hoardingCode}</span>
                  <p className="text-slate-600">{h.title} ({h.city})</p>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => handleApproveHoarding(h.id, 'APPROVED')} className="rounded bg-emerald-600 p-1.5 text-white"><Check className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => handleApproveHoarding(h.id, 'REJECTED')} className="rounded bg-red-600 p-1.5 text-white"><X className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
            {!data?.pendingOwners?.length && !data?.pendingHoardings?.length && (
              <p className="text-xs text-slate-500">All owner verifications and hoarding listings are up to date.</p>
            )}
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
