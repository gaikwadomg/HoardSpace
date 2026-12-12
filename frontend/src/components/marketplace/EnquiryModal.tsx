'use client';

import React, { useState } from 'react';
import { X, Send, CheckCircle2 } from 'lucide-react';
import type { HoardingItem } from '@/types/marketplace';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/authContext';
import { useToast } from '@/components/ui/Toast';

export function EnquiryModal({
  hoarding,
  onClose,
}: {
  hoarding: HoardingItem | null;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: user?.fullName || '',
    company: user?.advertiserProfile?.companyName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    campaignStartDate: new Date().toISOString().slice(0, 10),
    campaignEndDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    budget: hoarding ? String(hoarding.monthlyPrice) : '250000',
    requirements: '',
  });

  if (!hoarding) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ enquiryNumber: string }>('/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          hoardingId: hoarding.id,
          ...form,
          budget: Number(form.budget),
        }),
      });
      setSubmittedCode(res.enquiryNumber);
      showToast('Enquiry submitted successfully', 'success', `Ref: ${res.enquiryNumber}`);
    } catch (err) {
      showToast(
        'Could not submit enquiry',
        'error',
        err instanceof Error ? err.message : 'Please ensure backend API is running.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-elevated">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        {submittedCode ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h3 className="mt-4 text-xl font-bold text-slate-900">Enquiry Received</h3>
            <p className="mt-2 text-sm text-slate-600">
              Your enquiry ID is <strong className="font-mono text-slate-900">{submittedCode}</strong>.
              Both the hoarding owner and our operations team have been notified.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-lg bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <h3 className="text-lg font-bold text-slate-900">Enquire About Hoarding</h3>
            <p className="mt-1 text-xs text-slate-500">
              {hoarding.hoardingCode} · {hoarding.title} ({hoarding.locality}, {hoarding.city})
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Your Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="Siddharth Mehta"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Company</label>
                  <input
                    required
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="Apex Retail Ltd."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="+91 98200 00000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Campaign Start</label>
                  <input
                    type="date"
                    required
                    value={form.campaignStartDate}
                    onChange={(e) => setForm({ ...form, campaignStartDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Campaign End</label>
                  <input
                    type="date"
                    required
                    value={form.campaignEndDate}
                    onChange={(e) => setForm({ ...form, campaignEndDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Budget (₹)</label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Campaign Requirements</label>
                <textarea
                  required
                  rows={3}
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  placeholder="Share creative specs, mounting preferences, or multi-month discount request..."
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
