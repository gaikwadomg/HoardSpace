'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

interface UserRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  ownerProfile?: { companyName: string; verificationStatus: string; gstNumber?: string | null } | null;
  advertiserProfile?: { companyName: string } | null;
}

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [showNewOwner, setShowNewOwner] = useState(false);
  const [ownerForm, setOwnerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    companyName: '',
    city: '',
    gstNumber: '',
  });

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<UserRow[]>('/auth/users');
      setUsers(data);
    } catch {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleApproval = async (userId: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await apiRequest(`/auth/users/${userId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      showToast(`Owner ${decision.toLowerCase()}`, 'success');
      load();
    } catch (err) {
      showToast('Failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleCreateOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/owners', { method: 'POST', body: JSON.stringify(ownerForm) });
      showToast('Hoarding Owner created & approved', 'success');
      setShowNewOwner(false);
      load();
    } catch (err) {
      showToast('Create failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell
      role="ADMIN"
      title="Users & Owner Verification"
      subtitle="Manage advertisers, hoarding owners, and KYC approvals"
      actions={
        <button
          type="button"
          onClick={() => setShowNewOwner(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Create Owner
        </button>
      }
    >
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">User</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Company / GST</th>
                <th className="px-4 py-3.5">Account Status</th>
                <th className="px-4 py-3.5">Owner KYC</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-4">
                    <div className="font-semibold text-slate-900">{u.fullName}</div>
                    <div className="text-slate-500">{u.email} · {u.phone}</div>
                  </td>
                  <td className="px-4 py-4"><Badge tone="info">{u.role}</Badge></td>
                  <td className="px-4 py-4">
                    <div>{u.ownerProfile?.companyName || u.advertiserProfile?.companyName || '—'}</div>
                    <div className="font-mono text-[11px] text-slate-400">{u.ownerProfile?.gstNumber || ''}</div>
                  </td>
                  <td className="px-4 py-4"><Badge tone={getStatusTone(u.status)}>{u.status}</Badge></td>
                  <td className="px-4 py-4">
                    {u.ownerProfile ? (
                      <Badge tone={getStatusTone(u.ownerProfile.verificationStatus)}>
                        {u.ownerProfile.verificationStatus}
                      </Badge>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-4 text-right space-x-1.5">
                    {u.ownerProfile && u.ownerProfile.verificationStatus !== 'APPROVED' && (
                      <>
                        <button type="button" onClick={() => handleApproval(u.id, 'APPROVED')} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"><Check className="h-3 w-3" /> Approve</button>
                        <button type="button" onClick={() => handleApproval(u.id, 'REJECTED')} className="inline-flex items-center gap-1 rounded bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"><X className="h-3 w-3" /> Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {showNewOwner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-elevated">
            <h3 className="text-lg font-bold text-slate-900">Create Verified Hoarding Owner</h3>
            <form onSubmit={handleCreateOwner} className="mt-4 space-y-3 text-xs">
              <input required placeholder="Full Name" value={ownerForm.fullName} onChange={(e) => setOwnerForm({ ...ownerForm, fullName: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
              <input required placeholder="Company Name" value={ownerForm.companyName} onChange={(e) => setOwnerForm({ ...ownerForm, companyName: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
              <input type="email" required placeholder="Email" value={ownerForm.email} onChange={(e) => setOwnerForm({ ...ownerForm, email: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
              <input required placeholder="Phone" value={ownerForm.phone} onChange={(e) => setOwnerForm({ ...ownerForm, phone: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
              <input placeholder="City" value={ownerForm.city} onChange={(e) => setOwnerForm({ ...ownerForm, city: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
              <input placeholder="GST Number" value={ownerForm.gstNumber} onChange={(e) => setOwnerForm({ ...ownerForm, gstNumber: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded-lg bg-blue-600 py-2 font-semibold text-white">Create Owner</button>
                <button type="button" onClick={() => setShowNewOwner(false)} className="rounded-lg border px-4 py-2">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
