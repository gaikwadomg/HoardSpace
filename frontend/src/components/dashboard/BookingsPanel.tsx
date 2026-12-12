'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, X, Star } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { formatDateIST, formatINR } from '@/lib/utils';

interface BookingRecord {
  id: string;
  bookingNumber: string;
  hoardingId: string;
  startDate: string;
  endDate: string;
  agreedMonthlyPrice: number;
  status: string;
  hoarding: { hoardingCode: string; title: string; city: string };
  advertiser: { fullName: string; email: string };
  review?: { id: string } | null;
}

interface ReservationRecord {
  id: string;
  startDate: string;
  endDate: string;
  status: string;
  expiresAt: string;
  hoarding: { hoardingCode: string; title: string; city: string };
}

export function BookingsPanel({ role }: { role: 'ADMIN' | 'OWNER' | 'ADVERTISER' }) {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewTarget, setReviewTarget] = useState<BookingRecord | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: '5', title: '', comment: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ bookings: BookingRecord[]; reservations: ReservationRecord[] }>(
        '/bookings'
      );
      setBookings(data.bookings);
      setReservations(data.reservations);
    } catch {
      setBookings([]);
      setReservations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async (id: string) => {
    try {
      await apiRequest(`/bookings/${id}/confirm`, { method: 'PATCH' });
      showToast('Booking confirmed (no date conflicts)', 'success');
      load();
    } catch (err) {
      showToast('Conflict or error', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await apiRequest(`/bookings/${id}/cancel`, { method: 'PATCH' });
      showToast('Booking cancelled', 'info');
      load();
    } catch (err) {
      showToast('Cancel failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          hoardingId: reviewTarget.hoardingId,
          bookingId: reviewTarget.id,
          rating: Number(reviewForm.rating),
          title: reviewForm.title,
          comment: reviewForm.comment,
        }),
      });
      showToast('Verified review published', 'success');
      setReviewTarget(null);
      load();
    } catch (err) {
      showToast('Review failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  if (loading) return <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />;

  return (
    <div className="space-y-6">
      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="Booking requests and confirmed campaigns appear here with automatic conflict prevention."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">Bookings</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Hoarding</th>
                  <th className="px-4 py-3">Advertiser</th>
                  <th className="px-4 py-3">Campaign Dates</th>
                  <th className="px-4 py-3">Monthly Rate</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900">{b.bookingNumber}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{b.hoarding.hoardingCode}</div>
                      <div className="text-slate-500">{b.hoarding.title}</div>
                    </td>
                    <td className="px-4 py-3.5">{b.advertiser.fullName}</td>
                    <td className="px-4 py-3.5 tabular-nums">
                      {formatDateIST(b.startDate)} → {formatDateIST(b.endDate)}
                    </td>
                    <td className="px-4 py-3.5 font-bold tabular-nums">{formatINR(b.agreedMonthlyPrice)}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={getStatusTone(b.status)}>{b.status}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2">
                      {(role === 'ADMIN' || role === 'OWNER') && b.status === 'REQUESTED' && (
                        <button
                          type="button"
                          onClick={() => handleConfirm(b.id)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3 w-3" /> Confirm
                        </button>
                      )}
                      {b.status === 'REQUESTED' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(b.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          <X className="h-3 w-3" /> Cancel
                        </button>
                      )}
                      {role === 'ADVERTISER' && b.status === 'COMPLETED' && !b.review && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(b)}
                          className="inline-flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          <Star className="h-3 w-3" /> Review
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

      {reservations.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-900">Temporary Reservation Holds</h3>
          <div className="mt-3 space-y-2">
            {reservations.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{r.hoarding.hoardingCode}</span>
                  <span className="ml-2 text-slate-600">
                    {formatDateIST(r.startDate)} → {formatDateIST(r.endDate)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-500">Expires {formatDateIST(r.expiresAt)}</span>
                  <Badge tone={getStatusTone(r.status)}>{r.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-elevated">
            <h3 className="text-lg font-bold text-slate-900">Submit Verified Review</h3>
            <p className="mt-1 text-xs text-slate-500">{reviewTarget.hoarding.title}</p>
            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold">Rating (1–5)</label>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold">Headline</label>
                <input
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold">Review Comment</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 rounded-lg bg-blue-600 py-2 font-semibold text-white">
                  Submit Review
                </button>
                <button type="button" onClick={() => setReviewTarget(null)} className="rounded-lg border px-4 py-2">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
