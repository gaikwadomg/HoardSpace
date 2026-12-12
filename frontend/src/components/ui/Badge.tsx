import React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function getStatusTone(status: string): BadgeTone {
  const s = status.toUpperCase();
  if (
    ['AVAILABLE', 'APPROVED', 'ACTIVE', 'PAID', 'CONFIRMED', 'COMPLETED', 'SENT', 'RENEWED'].includes(
      s
    )
  ) {
    return 'success';
  }
  if (
    [
      'PENDING',
      'PENDING_APPROVAL',
      'RESERVED',
      'PARTIALLY_PAID',
      'EXPIRING_90',
      'EXPIRING_60',
      'EXPIRING_30',
      'RENEWAL_IN_PROGRESS',
      'NEGOTIATION',
      'CONTACTED',
      'QUOTATION_SENT',
      'QUEUED',
    ].includes(s)
  ) {
    return 'warning';
  }
  if (['OCCUPIED', 'NEW', 'BOOKING_REQUESTED'].includes(s)) {
    return 'info';
  }
  if (
    ['EXPIRED', 'EXPIRING_7', 'OVERDUE', 'REJECTED', 'FAILED', 'CANCELLED', 'TERMINATED'].includes(
      s
    )
  ) {
    return 'danger';
  }
  return 'neutral';
}
