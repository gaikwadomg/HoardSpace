'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, Maximize2, Lightbulb, Star, ShieldCheck, ArrowUpRight } from 'lucide-react';
import type { HoardingItem } from '@/types/marketplace';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { cn, formatINR } from '@/lib/utils';

export function HoardingCard({
  hoarding,
  highlighted = false,
  onMouseEnter,
  onMouseLeave,
  onEnquire,
}: {
  hoarding: HoardingItem;
  highlighted?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onEnquire?: (hoarding: HoardingItem) => void;
}) {
  const imageUrl = hoarding.images?.[0]?.url || '/images/hoardings/hero-billboard.jpg';
  const effectiveAvailability =
    hoarding.isAvailableForSelectedDates === false
      ? 'OCCUPIED'
      : hoarding.isAvailableForSelectedDates === true
      ? 'AVAILABLE'
      : hoarding.availabilityStatus;

  const ownerName = hoarding.owner?.ownerProfile?.companyName || hoarding.owner?.fullName || 'Verified Owner';
  const isVerified = hoarding.owner?.ownerProfile?.verificationStatus === 'APPROVED';

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={cn(
        'group flex flex-col overflow-hidden rounded-xl border bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated',
        highlighted ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={hoarding.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone={getStatusTone(effectiveAvailability)}>
            {effectiveAvailability.replace(/_/g, ' ')}
          </Badge>
          <Badge tone="neutral" className="bg-white/90 backdrop-blur">
            {hoarding.hoardingType.replace(/_/g, ' ')}
          </Badge>
        </div>
        <div className="absolute bottom-3 right-3 rounded-lg bg-navy-900/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur tabular-nums">
          {hoarding.widthFt} × {hoarding.heightFt} ft
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/hoardings/${hoarding.id}`}
            className="line-clamp-2 text-base font-semibold text-slate-900 hover:text-blue-600"
          >
            {hoarding.title}
          </Link>
          <div className="flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{hoarding.averageRating ? hoarding.averageRating.toFixed(1) : 'New'}</span>
          </div>
        </div>

        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">
            {hoarding.locality}, {hoarding.city} · {hoarding.pinCode}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
            {hoarding.widthFt * hoarding.heightFt} sq.ft
          </span>
          <span className="inline-flex items-center gap-1">
            <Lightbulb className="h-3.5 w-3.5 text-slate-400" />
            {hoarding.lightingStatus.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          {isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
          <span className="truncate">{ownerName}</span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
          <div>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              {formatINR(hoarding.monthlyPrice)}
            </span>
            <span className="text-xs text-slate-500">/month</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/hoardings/${hoarding.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            {onEnquire ? (
              <button
                type="button"
                onClick={() => onEnquire(hoarding)}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                Enquire Now
              </button>
            ) : (
              <Link
                href={`/hoardings/${hoarding.id}#enquire`}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                Enquire Now
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
