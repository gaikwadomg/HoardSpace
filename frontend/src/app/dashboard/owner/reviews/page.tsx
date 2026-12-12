'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

interface OwnerReview {
  id: string;
  rating: number;
  comment: string;
  ownerReply?: string | null;
  hoarding: { hoardingCode: string; title: string };
  advertiser: { fullName: string };
}

export default function OwnerReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<OwnerReview[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<OwnerReview[]>('/reviews');
      setReviews(data);
    } catch {
      setReviews([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sendReply = async (id: string) => {
    const ownerReply = replyDrafts[id]?.trim();
    if (!ownerReply) return;
    try {
      await apiRequest(`/reviews/${id}/reply`, {
        method: 'PATCH',
        body: JSON.stringify({ ownerReply }),
      });
      showToast('Reply published', 'success');
      load();
    } catch (err) {
      showToast('Reply failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell role="OWNER" title="Ratings & Reviews" subtitle="Respond to verified advertiser feedback">
      <div className="space-y-4">
        {reviews.map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-slate-900">
                {r.hoarding.hoardingCode} — {r.hoarding.title}
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                <Star className="h-3.5 w-3.5 fill-amber-400" /> {r.rating}/5
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-700">{r.comment}</p>
            <p className="mt-1 text-[11px] text-slate-400">By {r.advertiser.fullName}</p>
            {r.ownerReply ? (
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                <strong>Your Response:</strong> {r.ownerReply}
              </div>
            ) : (
              <div className="mt-3 flex gap-2">
                <input
                  value={replyDrafts[r.id] || ''}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [r.id]: e.target.value })}
                  placeholder="Write a professional reply..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => sendReply(r.id)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Reply
                </button>
              </div>
            )}
          </Card>
        ))}
        {reviews.length === 0 && (
          <Card className="p-8 text-center text-xs text-slate-500">No reviews on your hoardings yet.</Card>
        )}
      </div>
    </DashboardShell>
  );
}
