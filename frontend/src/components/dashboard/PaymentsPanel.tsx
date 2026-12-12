'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { PAYMENT_STATUSES } from '@hoardspace/shared';
import { apiRequest } from '@/lib/api';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatDateIST, formatINR } from '@/lib/utils';

interface PaymentRecord {
  id: string;
  amountDue: number;
  amountReceived: number;
  paymentDate?: string | null;
  paymentMethod: string;
  transactionReference?: string | null;
  paymentStatus: string;
  contract: {
    id: string;
    contractNumber: string;
    clientCompanyName: string;
    hoarding: { hoardingCode: string };
    owner: { fullName: string };
  };
}

export function PaymentsPanel({ canRecord }: { canRecord: boolean }) {
  const { showToast } = useToast();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [contracts, setContracts] = useState<{ id: string; contractNumber: string; clientCompanyName: string; totalContractValue: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    contractId: '',
    amountDue: '',
    amountReceived: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'BANK_TRANSFER',
    transactionReference: '',
    paymentStatus: 'PAID',
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<PaymentRecord[]>('/payments');
      setPayments(data);
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openModal = async () => {
    setShowModal(true);
    try {
      const c = await apiRequest<{ id: string; contractNumber: string; clientCompanyName: string; totalContractValue: number }[]>('/contracts');
      setContracts(c);
    } catch {
      // Ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/payments', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          amountDue: Number(form.amountDue),
          amountReceived: Number(form.amountReceived),
        }),
      });
      showToast('Payment recorded and contract ledger updated', 'success');
      setShowModal(false);
      load();
    } catch (err) {
      showToast('Failed to record payment', 'error', err instanceof Error ? err.message : '');
    }
  };

  if (loading) return <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />;

  return (
    <div className="space-y-6">
      {canRecord && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Record Manual Payment
          </button>
        </div>
      )}

      {payments.length === 0 ? (
        <EmptyState
          title="No payment records yet"
          description="Contract payments, NEFT/RTGS references, and Razorpay transactions are tracked here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Contract / Client</th>
                  <th className="px-4 py-3.5">Hoarding / Owner</th>
                  <th className="px-4 py-3.5">Amount Due</th>
                  <th className="px-4 py-3.5">Received</th>
                  <th className="px-4 py-3.5">Method &amp; Ref</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-4">
                      <div className="font-mono font-bold text-slate-900">{p.contract.contractNumber}</div>
                      <div className="text-slate-600">{p.contract.clientCompanyName}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800">{p.contract.hoarding.hoardingCode}</div>
                      <div className="text-slate-500">{p.contract.owner.fullName}</div>
                    </td>
                    <td className="px-4 py-4 tabular-nums">{formatINR(p.amountDue)}</td>
                    <td className="px-4 py-4 font-bold text-emerald-700 tabular-nums">
                      {formatINR(p.amountReceived)}
                    </td>
                    <td className="px-4 py-4">
                      <div>{p.paymentMethod.replace(/_/g, ' ')}</div>
                      <div className="font-mono text-[11px] text-slate-400">{p.transactionReference || '—'}</div>
                    </td>
                    <td className="px-4 py-4 tabular-nums">
                      {p.paymentDate ? formatDateIST(p.paymentDate) : '—'}
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={getStatusTone(p.paymentStatus)}>{p.paymentStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-elevated">
            <button type="button" onClick={() => setShowModal(false)} className="absolute right-4 top-4 text-slate-400">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">Record Manual Payment</h3>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold">Contract</label>
                <select
                  required
                  value={form.contractId}
                  onChange={(e) => {
                    const c = contracts.find((item) => item.id === e.target.value);
                    setForm({
                      ...form,
                      contractId: e.target.value,
                      amountDue: c ? String(c.totalContractValue) : '',
                      amountReceived: c ? String(c.totalContractValue) : '',
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="">Select contract...</option>
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNumber} — {c.clientCompanyName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold">Amount Due (₹)</label>
                  <input
                    type="number"
                    required
                    value={form.amountDue}
                    onChange={(e) => setForm({ ...form, amountDue: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Amount Received (₹)</label>
                  <input
                    type="number"
                    required
                    value={form.amountReceived}
                    onChange={(e) => setForm({ ...form, amountReceived: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold">Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {['BANK_TRANSFER', 'UPI', 'CHEQUE', 'CASH', 'RAZORPAY', 'OTHER'].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Status</label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold">Payment Date</label>
                  <input
                    type="date"
                    value={form.paymentDate}
                    onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Transaction Reference / UTR</label>
                  <input
                    value={form.transactionReference}
                    onChange={(e) => setForm({ ...form, transactionReference: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <button type="submit" className="w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white">
                Save Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
