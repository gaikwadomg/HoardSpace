'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

interface ReviewRow {
  id: string;
  rating: number;
  comment: string;
  ownerReply?: string | null;
  isApproved: boolean;
  hoarding: { hoardingCode: string; title: string };
  advertiser: { fullName: string };
}

export default function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<ReviewRow[]>('/reviews');
      setReviews(data);
    } catch {
      setReviews([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleModerate = async (id: string, isApproved: boolean) => {
    try {
      await apiRequest(`/reviews/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ isApproved }),
      });
      showToast('Review moderation updated', 'success');
      load();
    } catch (err) {
      showToast('Action failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell role="ADMIN" title="Ratings & Reviews Moderation">
      <div className="space-y-4">
        {reviews.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">{r.hoarding.hoardingCode}</span>
                  <span className="text-sm font-semibold text-slate-800">{r.hoarding.title}</span>
                  <Badge tone={r.isApproved ? 'success' : 'danger'}>{r.isApproved ? 'Approved' : 'Hidden'}</Badge>
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400" /> {r.rating}/5 by {r.advertiser.fullName}
                </p>
                <p className="mt-2 text-xs text-slate-600">{r.comment}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleModerate(r.id, !r.isApproved)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
              >
                {r.isApproved ? 'Hide Review' : 'Approve Review'}
              </button>
            </div>
          </Card>
        ))}
        {reviews.length === 0 && (
          <Card className="p-8 text-center text-xs text-slate-500">No verified reviews submitted yet.</Card>
        )}
      </div>
    </DashboardShell>
  );
}
