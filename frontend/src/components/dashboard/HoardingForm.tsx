'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HOARDING_TYPES, LIGHTING_OPTIONS } from '@hoardspace/shared';
import { apiRequest } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/Toast';

export function HoardingForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState<FileList | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    locality: '',
    fullAddress: '',
    pinCode: '',
    latitude: '19.076',
    longitude: '72.8777',
    widthFt: '40',
    heightFt: '20',
    hoardingType: 'BILLBOARD',
    monthlyPrice: '200000',
    yearlyPrice: '2200000',
    lightingStatus: 'FRONT_LIT',
    trafficVisibility: '',
    nearbyLandmarks: '',
    advertisingPermissions: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await apiRequest<{ id: string }>('/hoardings', {
        method: 'POST',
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

      if (files && files.length > 0) {
        const fd = new FormData();
        Array.from(files).forEach((f) => fd.append('images', f));
        await apiRequest(`/hoardings/${created.id}/images`, {
          method: 'POST',
          body: fd,
          isFormData: true,
        });
      }

      showToast('Hoarding listing created successfully', 'success');
      router.push(redirectTo);
    } catch (err) {
      showToast('Failed to save hoarding', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700">Hoarding Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Link Road Malad Junction Illuminated Unipole"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700">City</label>
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700">State</label>
            <input
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Locality</label>
            <input
              required
              value={form.locality}
              onChange={(e) => setForm({ ...form, locality: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700">6-Digit PIN Code</label>
            <input
              required
              pattern="\d{6}"
              value={form.pinCode}
              onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700">Full Address</label>
            <input
              required
              value={form.fullAddress}
              onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700">GPS Latitude</label>
            <input
              type="number"
              step="any"
              required
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700">GPS Longitude</label>
            <input
              type="number"
              step="any"
              required
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700">Width (ft)</label>
            <input
              type="number"
              required
              value={form.widthFt}
              onChange={(e) => setForm({ ...form, widthFt: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Height (ft)</label>
            <input
              type="number"
              required
              value={form.heightFt}
              onChange={(e) => setForm({ ...form, heightFt: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700">Hoarding Type</label>
            <select
              value={form.hoardingType}
              onChange={(e) => setForm({ ...form, hoardingType: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {HOARDING_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-700">Lighting Status</label>
            <select
              value={form.lightingStatus}
              onChange={(e) => setForm({ ...form, lightingStatus: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {LIGHTING_OPTIONS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700">Monthly Rental Price (₹)</label>
            <input
              type="number"
              required
              value={form.monthlyPrice}
              onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Yearly Rental Price (₹)</label>
            <input
              type="number"
              required
              value={form.yearlyPrice}
              onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700">Traffic &amp; Visibility</label>
            <input
              required
              value={form.trafficVisibility}
              onChange={(e) => setForm({ ...form, trafficVisibility: e.target.value })}
              placeholder="e.g., 1,20,000 daily vehicles; 300m clear view"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Nearby Landmarks</label>
            <input
              required
              value={form.nearbyLandmarks}
              onChange={(e) => setForm({ ...form, nearbyLandmarks: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700">Advertising Permissions / Permit Info</label>
            <input
              required
              value={form.advertisingPermissions}
              onChange={(e) => setForm({ ...form, advertisingPermissions: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700">Site Photographs (Multiple JPEG/PNG/WEBP)</label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFiles(e.target.files)}
              className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? 'Submitting Hoarding...' : 'Save Hoarding Listing'}
        </button>
      </form>
    </Card>
  );
}
