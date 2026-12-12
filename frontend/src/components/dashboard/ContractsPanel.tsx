'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Upload,
  RefreshCw,
  Download,
  Plus,
  History,
  X,
  Clock,
} from 'lucide-react';
import { RENEWAL_STATUSES, type ContractExpiryBreakdown } from '@hoardspace/shared';
import { apiRequest, getApiBaseUrl, getStoredToken } from '@/lib/api';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatDateIST, formatINR } from '@/lib/utils';

export interface ContractRecord {
  id: string;
  contractNumber: string;
  hoardingId: string;
  ownerId: string;
  advertiserId: string;
  previousContractId?: string | null;
  clientCompanyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  startDate: string;
  endDate: string;
  monthlyRentalAmount: number;
  totalContractValue: number;
  securityDeposit: number;
  paymentStatus: string;
  contractStatus: string;
  hoarding: { id: string; hoardingCode: string; title: string; city: string; locality: string };
  owner: { id: string; fullName: string; email: string };
  documents: { id: string; fileName: string; createdAt: string }[];
  expiry: ContractExpiryBreakdown;
}

const BUCKET_OPTIONS = [
  { value: 'ALL', label: 'All Contracts' },
  { value: 'ACTIVE', label: 'Active (>90d)' },
  { value: 'EXPIRING_90', label: 'Expiring <=90d' },
  { value: 'EXPIRING_60', label: 'Expiring <=60d' },
  { value: 'EXPIRING_30', label: 'Expiring <=30d' },
  { value: 'EXPIRING_7', label: 'Expiring <=7d' },
  { value: 'RENEWAL_IN_PROGRESS', label: 'Renewal in Progress' },
  { value: 'EXPIRED', label: 'Expired' },
];

export function ContractsPanel({ role }: { role: 'ADMIN' | 'OWNER' | 'ADVERTISER' }) {
  const { showToast } = useToast();
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [bucketFilter, setBucketFilter] = useState('ALL');
  const [clientFilter, setClientFilter] = useState('');

  // Create Contract modal state (Admin)
  const [showCreate, setShowCreate] = useState(false);
  const [hoardingsList, setHoardingsList] = useState<{ id: string; hoardingCode: string; title: string; monthlyPrice: number }[]>([]);
  const [advertisersList, setAdvertisersList] = useState<{ id: string; fullName: string; email: string; phone: string; advertiserProfile?: { companyName: string } | null }[]>([]);
  const [createForm, setCreateForm] = useState({
    hoardingId: '',
    advertiserId: '',
    clientCompanyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    monthlyRentalAmount: '',
    totalContractValue: '',
    securityDeposit: '0',
    notes: '',
  });

  // Renewal modal state (Admin)
  const [renewTarget, setRenewTarget] = useState<ContractRecord | null>(null);
  const [renewForm, setRenewForm] = useState({
    renewalStatus: 'CLIENT_CONTACTED',
    newStartDate: '',
    newEndDate: '',
    newMonthlyRentalAmount: '',
    newTotalContractValue: '',
    notes: '',
  });

  const loadContracts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (bucketFilter !== 'ALL') params.set('expiryBucket', bucketFilter);
      if (clientFilter.trim()) params.set('client', clientFilter.trim());
      const data = await apiRequest<ContractRecord[]>(`/contracts?${params.toString()}`);
      setContracts(data);
    } catch (err) {
      showToast('Failed to load contracts', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [bucketFilter, clientFilter, showToast]);

  useEffect(() => {
    loadContracts();
  }, [loadContracts]);

  const openCreateModal = async () => {
    setShowCreate(true);
    try {
      const [hrds, usrs] = await Promise.all([
        apiRequest<{ id: string; hoardingCode: string; title: string; monthlyPrice: number }[]>('/hoardings/manage'),
        apiRequest<{ id: string; fullName: string; email: string; phone: string; advertiserProfile?: { companyName: string } | null }[]>('/auth/users?role=ADVERTISER'),
      ]);
      setHoardingsList(hrds);
      setAdvertisersList(usrs);
    } catch {
      // Ignore if lookup fails
    }
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/contracts', {
        method: 'POST',
        body: JSON.stringify({
          ...createForm,
          monthlyRentalAmount: Number(createForm.monthlyRentalAmount),
          totalContractValue: Number(createForm.totalContractValue),
          securityDeposit: Number(createForm.securityDeposit),
        }),
      });
      showToast('Contract created successfully', 'success');
      setShowCreate(false);
      loadContracts();
    } catch (err) {
      showToast('Contract creation failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleUploadPdf = async (contractId: string, file: File) => {
    const fd = new FormData();
    fd.append('document', file);
    try {
      await apiRequest(`/contracts/${contractId}/documents`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      showToast('Signed contract PDF uploaded', 'success');
      loadContracts();
    } catch (err) {
      showToast('Upload failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDownloadPdf = async (contractId: string, docId: string, fileName: string) => {
    const token = getStoredToken();
    const res = await fetch(`${getApiBaseUrl()}/contracts/${contractId}/documents/${docId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      showToast('Download denied or file missing', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRenewalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    try {
      await apiRequest(`/contracts/${renewTarget.id}/renew`, {
        method: 'POST',
        body: JSON.stringify({
          ...renewForm,
          ...(renewForm.newMonthlyRentalAmount
            ? { newMonthlyRentalAmount: Number(renewForm.newMonthlyRentalAmount) }
            : {}),
          ...(renewForm.newTotalContractValue
            ? { newTotalContractValue: Number(renewForm.newTotalContractValue) }
            : {}),
        }),
      });
      showToast(
        renewForm.renewalStatus === 'RENEWED'
          ? 'Contract renewed! New linked contract created and history preserved.'
          : 'Renewal status updated',
        'success'
      );
      setRenewTarget(null);
      loadContracts();
    } catch (err) {
      showToast('Renewal update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-6">
      {/* Expiry Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {BUCKET_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setBucketFilter(opt.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  bucketFilter === opt.value
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              placeholder="Search client or CNT ID..."
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
            />
            {role === 'ADMIN' && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" /> New Contract
              </button>
            )}
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : contracts.length === 0 ? (
        <EmptyState
          title="No contracts match this filter"
          description="Contracts appear here with live Asia/Kolkata expiry countdowns and PDF archives."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Contract / Client</th>
                  <th className="px-4 py-3.5">Hoarding</th>
                  <th className="px-4 py-3.5">Term Dates</th>
                  <th className="px-4 py-3.5">Expiry Countdown</th>
                  <th className="px-4 py-3.5">Value / Payment</th>
                  <th className="px-4 py-3.5">Signed PDF</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {contracts.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900">
                        {role === 'ADMIN' ? (
                          <Link
                            href={`/dashboard/admin/contracts/${c.id}`}
                            className="text-blue-600 hover:underline"
                          >
                            {c.contractNumber}
                          </Link>
                        ) : (
                          c.contractNumber
                        )}
                        {c.previousContractId && (
                          <span title="Renewed from previous contract">
                            <History className="h-3.5 w-3.5 text-blue-600" />
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 font-semibold text-slate-800">{c.clientCompanyName}</div>
                      <div className="text-[11px] text-slate-500">{c.contactPerson}</div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-900">{c.hoarding.hoardingCode}</div>
                      <div className="max-w-[200px] truncate text-slate-600">{c.hoarding.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {c.hoarding.locality}, {c.hoarding.city}
                      </div>
                    </td>

                    <td className="px-4 py-4 tabular-nums text-slate-700">
                      <div>Start: {formatDateIST(c.startDate)}</div>
                      <div className="font-semibold">End: {formatDateIST(c.endDate)}</div>
                      <div className="mt-1">
                        <Badge tone={getStatusTone(c.contractStatus)}>{c.contractStatus}</Badge>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <Badge tone={getStatusTone(c.expiry.bucket)}>
                        <Clock className="h-3 w-3" />
                        {c.expiry.label}
                      </Badge>
                      <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                        {c.expiry.yearsRemaining}y · {c.expiry.monthsRemaining}m · {c.expiry.daysRemaining}d
                      </div>
                    </td>

                    <td className="px-4 py-4 tabular-nums">
                      <div className="font-bold text-slate-900">{formatINR(c.totalContractValue)}</div>
                      <div className="text-[11px] text-slate-500">{formatINR(c.monthlyRentalAmount)}/mo</div>
                      <div className="mt-1">
                        <Badge tone={getStatusTone(c.paymentStatus)}>{c.paymentStatus}</Badge>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      {c.documents.length > 0 ? (
                        <div className="space-y-1">
                          {c.documents.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => handleDownloadPdf(c.id, d.id, d.fileName)}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                            >
                              <Download className="h-3 w-3" /> {d.fileName.slice(0, 18)}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">No PDF</span>
                      )}

                      {(role === 'ADMIN' || role === 'OWNER') && (
                        <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600">
                          <Upload className="h-3 w-3" /> Upload PDF
                          <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadPdf(c.id, file);
                            }}
                          />
                        </label>
                      )}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {role === 'ADMIN' && c.contractStatus !== 'RENEWED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenewTarget(c);
                            const nextStart = new Date(new Date(c.endDate).getTime() + 86400000)
                              .toISOString()
                              .slice(0, 10);
                            const nextEnd = new Date(
                              new Date(c.endDate).getTime() + 365 * 86400000
                            )
                              .toISOString()
                              .slice(0, 10);
                            setRenewForm({
                              renewalStatus: 'CLIENT_CONTACTED',
                              newStartDate: nextStart,
                              newEndDate: nextEnd,
                              newMonthlyRentalAmount: String(c.monthlyRentalAmount),
                              newTotalContractValue: String(c.monthlyRentalAmount * 12),
                              notes: '',
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Renew
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Contract Modal (Admin) */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-elevated">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">Create New Contract</h3>
            <form onSubmit={handleCreateContract} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-slate-700">Hoarding</label>
                  <select
                    required
                    value={createForm.hoardingId}
                    onChange={(e) => {
                      const h = hoardingsList.find((item) => item.id === e.target.value);
                      setCreateForm({
                        ...createForm,
                        hoardingId: e.target.value,
                        monthlyRentalAmount: h ? String(h.monthlyPrice) : '',
                        totalContractValue: h ? String(h.monthlyPrice * 12) : '',
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="">Select hoarding...</option>
                    {hoardingsList.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.hoardingCode} — {h.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Advertiser Account</label>
                  <select
                    required
                    value={createForm.advertiserId}
                    onChange={(e) => {
                      const adv = advertisersList.find((u) => u.id === e.target.value);
                      setCreateForm({
                        ...createForm,
                        advertiserId: e.target.value,
                        clientCompanyName: adv?.advertiserProfile?.companyName || adv?.fullName || '',
                        contactPerson: adv?.fullName || '',
                        email: adv?.email || '',
                        phone: adv?.phone || '',
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="">Select advertiser...</option>
                    {advertisersList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-slate-700">Client Company</label>
                  <input
                    required
                    value={createForm.clientCompanyName}
                    onChange={(e) => setCreateForm({ ...createForm, clientCompanyName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Contact Person</label>
                  <input
                    required
                    value={createForm.contactPerson}
                    onChange={(e) => setCreateForm({ ...createForm, contactPerson: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Phone</label>
                  <input
                    required
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="font-semibold text-slate-700">Start Date</label>
                  <input
                    type="date"
                    required
                    value={createForm.startDate}
                    onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">End Date</label>
                  <input
                    type="date"
                    required
                    value={createForm.endDate}
                    onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Monthly (₹)</label>
                  <input
                    type="number"
                    required
                    value={createForm.monthlyRentalAmount}
                    onChange={(e) => setCreateForm({ ...createForm, monthlyRentalAmount: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Total Value (₹)</label>
                  <input
                    type="number"
                    required
                    value={createForm.totalContractValue}
                    onChange={(e) => setCreateForm({ ...createForm, totalContractValue: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Create Active Contract
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Renewal Workflow Modal */}
      {renewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-elevated">
            <button
              type="button"
              onClick={() => setRenewTarget(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-bold text-slate-900">
                Renew {renewTarget.contractNumber}
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Previous contract history is always preserved. Selecting &ldquo;RENEWED&rdquo; creates a linked successor contract.
            </p>

            <form onSubmit={handleRenewalSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Renewal Workflow Stage</label>
                <select
                  value={renewForm.renewalStatus}
                  onChange={(e) => setRenewForm({ ...renewForm, renewalStatus: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {RENEWAL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              {renewForm.renewalStatus === 'RENEWED' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700">New Start Date</label>
                    <input
                      type="date"
                      required
                      value={renewForm.newStartDate}
                      onChange={(e) => setRenewForm({ ...renewForm, newStartDate: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">New End Date</label>
                    <input
                      type="date"
                      required
                      value={renewForm.newEndDate}
                      onChange={(e) => setRenewForm({ ...renewForm, newEndDate: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">New Monthly Rent (₹)</label>
                    <input
                      type="number"
                      required
                      value={renewForm.newMonthlyRentalAmount}
                      onChange={(e) =>
                        setRenewForm({ ...renewForm, newMonthlyRentalAmount: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">New Total Value (₹)</label>
                    <input
                      type="number"
                      required
                      value={renewForm.newTotalContractValue}
                      onChange={(e) =>
                        setRenewForm({ ...renewForm, newTotalContractValue: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700">Renewal Notes</label>
                <textarea
                  rows={3}
                  value={renewForm.notes}
                  onChange={(e) => setRenewForm({ ...renewForm, notes: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  placeholder="Client discussion notes, revised rate confirmation..."
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Save Renewal Update
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
