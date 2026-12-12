'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { useAuth } from '@/lib/authContext';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export default function OwnerProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [kycFile, setKycFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    companyName: '',
    gstNumber: '',
    city: '',
    state: '',
    address: '',
  });

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        companyName: user.ownerProfile?.companyName || '',
        gstNumber: user.ownerProfile?.gstNumber || '',
        city: user.ownerProfile?.city || '',
        state: user.ownerProfile?.state || '',
        address: user.ownerProfile?.address || '',
      });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (kycFile) fd.append('kycDocument', kycFile);

    try {
      await apiRequest('/auth/profile', {
        method: 'PATCH',
        body: fd,
        isFormData: true,
      });
      await refreshUser();
      showToast('Business profile & KYC saved', 'success');
    } catch (err) {
      showToast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell role="OWNER" title="Business Profile & Verification">
      <Card className="max-w-2xl p-6">
        <div className="mb-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-blue-600" />
            <div>
              <p className="text-sm font-bold text-slate-900">Owner KYC Verification Status</p>
              <p className="text-xs text-slate-500">Required for public marketplace listing approval</p>
            </div>
          </div>
          <Badge tone={getStatusTone(user?.ownerProfile?.verificationStatus || 'PENDING')}>
            {user?.ownerProfile?.verificationStatus || 'PENDING'}
          </Badge>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="font-semibold">Contact Name</label>
              <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="font-semibold">Company Name</label>
              <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="font-semibold">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="font-semibold">GST Number</label>
              <input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="font-semibold">City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="font-semibold">State</label>
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="font-semibold">Registered Business Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="font-semibold">Upload Verification Document (GST / PAN / Trade License PDF/Image)</label>
            <input type="file" accept=".pdf,image/*" onChange={(e) => setKycFile(e.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border bg-slate-50 p-2" />
          </div>
          <button type="submit" className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            Save Business Profile
          </button>
        </form>
      </Card>
    </DashboardShell>
  );
}
