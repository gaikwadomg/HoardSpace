'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { HOARDING_TYPES, LIGHTING_OPTIONS } from '@hoardspace/shared';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export default function EditOwnerHoardingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    city: '',
    state: '',
    locality: '',
    fullAddress: '',
    pinCode: '',
    latitude: '',
    longitude: '',
    widthFt: '',
    heightFt: '',
    hoardingType: 'BILLBOARD',
    monthlyPrice: '',
    yearlyPrice: '',
    lightingStatus: 'FRONT_LIT',
    trafficVisibility: '',
    nearbyLandmarks: '',
    advertisingPermissions: '',
  });

  useEffect(() => {
    apiRequest<Record<string, unknown>>(`/hoardings/${String(params.id)}`)
      .then((h) => {
        setForm({
          title: String(h.title || ''),
          description: String(h.description || ''),
          city: String(h.city || ''),
          state: String(h.state || ''),
          locality: String(h.locality || ''),
          fullAddress: String(h.fullAddress || ''),
          pinCode: String(h.pinCode || ''),
          latitude: String(h.latitude || ''),
          longitude: String(h.longitude || ''),
          widthFt: String(h.widthFt || ''),
          heightFt: String(h.heightFt || ''),
          hoardingType: String(h.hoardingType || 'BILLBOARD'),
          monthlyPrice: String(h.monthlyPrice || ''),
          yearlyPrice: String(h.yearlyPrice || ''),
          lightingStatus: String(h.lightingStatus || 'FRONT_LIT'),
          trafficVisibility: String(h.trafficVisibility || ''),
          nearbyLandmarks: String(h.nearbyLandmarks || ''),
          advertisingPermissions: String(h.advertisingPermissions || ''),
        });
      })
      .catch(() => showToast('Failed to load hoarding', 'error'))
      .finally(() => setLoading(false));
  }, [params.id, showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/hoardings/${String(params.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...form,
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          widthFt: Number(form.widthFt),
          heightFt: Number(form.heightFt),
          monthlyPrice: Number(form.monthlyPrice),
          yearlyPrice: Number(form.yearlyPrice),
        }),
      });
      showToast('Hoarding listing updated', 'success');
      router.push('/dashboard/owner/hoardings');
    } catch (err) {
      showToast('Update failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell role="OWNER" title="Edit Hoarding Listing">
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white border border-slate-200" />
      ) : (
        <Card className="p-6">
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="font-semibold">Title</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold">Description</label>
                <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="font-semibold">City</label>
                <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="font-semibold">Locality</label>
                <input required value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="font-semibold">Monthly Price (₹)</label>
                <input type="number" required value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="font-semibold">Yearly Price (₹)</label>
                <input type="number" required value={form.yearlyPrice} onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="font-semibold">Hoarding Type</label>
                <select value={form.hoardingType} onChange={(e) => setForm({ ...form, hoardingType: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm">
                  {HOARDING_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold">Lighting</label>
                <select value={form.lightingStatus} onChange={(e) => setForm({ ...form, lightingStatus: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm">
                  {LIGHTING_OPTIONS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
            </div>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </Card>
      )}
    </DashboardShell>
  );
}
