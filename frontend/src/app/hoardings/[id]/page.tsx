'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Maximize2,
  Lightbulb,
  ShieldCheck,
  Star,
  Heart,
  Calendar,
  Eye,
  Landmark,
  FileCheck2,
  ArrowLeft,
  BookmarkCheck,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { InteractiveMap } from '@/components/marketplace/InteractiveMap';
import { HoardingCard } from '@/components/marketplace/HoardingCard';
import { EnquiryModal } from '@/components/marketplace/EnquiryModal';
import { apiRequest } from '@/lib/api';
import { SHOWCASE_FALLBACK_HOARDINGS } from '@/lib/catalogPreview';
import { useAuth } from '@/lib/authContext';
import { useToast } from '@/components/ui/Toast';
import { formatDateIST, formatINR } from '@/lib/utils';
import type { HoardingItem } from '@/types/marketplace';

interface HoardingDetail extends HoardingItem {
  bookedRanges?: { startDate: string; endDate: string; source: string }[];
  reviews?: {
    id: string;
    rating: number;
    title?: string;
    comment: string;
    ownerReply?: string | null;
    createdAt: string;
    advertiser: { fullName: string };
  }[];
  similar?: HoardingItem[];
  isSaved?: boolean;
}

export default function HoardingDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [hoarding, setHoarding] = useState<HoardingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [showEnquiry, setShowEnquiry] = useState(false);
  const [bookingDates, setBookingDates] = useState({
    startDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 37 * 86400000).toISOString().slice(0, 10),
  });
  const [bookingBusy, setBookingBusy] = useState(false);

  useEffect(() => {
    const id = String(params.id);
    apiRequest<HoardingDetail>(`/hoardings/${id}`)
      .then((res) => setHoarding(res))
      .catch(() => {
        const fallback =
          SHOWCASE_FALLBACK_HOARDINGS.find((h) => h.id === id) || SHOWCASE_FALLBACK_HOARDINGS[0];
        setHoarding({ ...fallback, bookedRanges: [], reviews: [], similar: SHOWCASE_FALLBACK_HOARDINGS.slice(1, 4) });
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  const handleToggleSave = async () => {
    if (!hoarding) return;
    if (!user) {
      showToast('Please log in to save hoardings', 'info');
      return;
    }
    try {
      const res = await apiRequest<{ saved: boolean }>(`/hoardings/${hoarding.id}/save`, {
        method: 'POST',
      });
      setHoarding({ ...hoarding, isSaved: res.saved });
      showToast(res.saved ? 'Saved to favourites' : 'Removed from saved', 'success');
    } catch (err) {
      showToast('Action failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleBookingOrHold = async (mode: 'reserve' | 'book') => {
    if (!hoarding) return;
    if (!user) {
      showToast('Please sign in as an Advertiser to request bookings', 'info');
      return;
    }
    setBookingBusy(true);
    try {
      await apiRequest(mode === 'reserve' ? '/bookings/reserve' : '/bookings', {
        method: 'POST',
        body: JSON.stringify({
          hoardingId: hoarding.id,
          startDate: bookingDates.startDate,
          endDate: bookingDates.endDate,
        }),
      });
      showToast(
        mode === 'reserve' ? '48-hour temporary reservation hold placed' : 'Booking request submitted',
        'success'
      );
    } catch (err) {
      showToast('Date conflict or error', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBookingBusy(false);
    }
  };

  if (loading || !hoarding) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="mx-auto max-w-7xl p-8">
          <div className="h-96 animate-pulse rounded-2xl bg-white border border-slate-200" />
        </div>
      </div>
    );
  }

  const images = hoarding.images?.length
    ? hoarding.images
    : [{ id: 'default', url: '/images/hoardings/hero-billboard.jpg', isPrimary: true }];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] pb-20 lg:pb-0">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Explore
          </Link>

          <button
            type="button"
            onClick={handleToggleSave}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Heart className={`h-4 w-4 ${hoarding.isSaved ? 'fill-red-500 text-red-500' : ''}`} />
            {hoarding.isSaved ? 'Saved' : 'Save Hoarding'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 8 Columns: Gallery, Specs, Map, Calendar, Reviews */}
          <div className="space-y-8 lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
              <div className="aspect-[16/9] w-full bg-slate-100">
                <img
                  src={images[activeImage]?.url}
                  alt={hoarding.title}
                  className="h-full w-full object-cover"
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto p-4">
                  {images.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${
                        i === activeImage ? 'border-blue-600' : 'border-transparent'
                      }`}
                    >
                      <img src={img.url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={getStatusTone(hoarding.availabilityStatus)}>
                  {hoarding.availabilityStatus.replace(/_/g, ' ')}
                </Badge>
                <Badge tone="info">{hoarding.hoardingType.replace(/_/g, ' ')}</Badge>
                <span className="font-mono text-xs text-slate-500">{hoarding.hoardingCode}</span>
              </div>

              <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
                {hoarding.title}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-blue-600" />
                {hoarding.fullAddress} — {hoarding.pinCode}
              </p>

              <p className="mt-5 text-sm leading-relaxed text-slate-700">{hoarding.description}</p>

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Dimensions</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900 tabular-nums">
                    <Maximize2 className="h-4 w-4 text-blue-600" />
                    {hoarding.widthFt} × {hoarding.heightFt} ft ({hoarding.widthFt * hoarding.heightFt} sq.ft)
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Lighting</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Lightbulb className="h-4 w-4 text-amber-500" />
                    {hoarding.lightingStatus.replace(/_/g, ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Rating</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {hoarding.averageRating.toFixed(1)} ({hoarding.reviewCount} reviews)
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
                <div className="rounded-xl bg-[#F8FAFC] p-4">
                  <Eye className="h-4 w-4 text-blue-600" />
                  <h4 className="mt-2 text-xs font-bold uppercase text-slate-500">Traffic &amp; Visibility</h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{hoarding.trafficVisibility}</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4">
                  <Landmark className="h-4 w-4 text-blue-600" />
                  <h4 className="mt-2 text-xs font-bold uppercase text-slate-500">Nearby Landmarks</h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{hoarding.nearbyLandmarks}</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4">
                  <FileCheck2 className="h-4 w-4 text-emerald-600" />
                  <h4 className="mt-2 text-xs font-bold uppercase text-slate-500">Permissions</h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{hoarding.advertisingPermissions}</p>
                </div>
              </div>
            </div>

            {/* Availability & Booked Ranges */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">Availability Calendar</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Real-time schedule calculated from confirmed contracts, bookings, and active holds.
              </p>

              {hoarding.bookedRanges && hoarding.bookedRanges.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {hoarding.bookedRanges.map((r, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-amber-900">
                        Occupied: {formatDateIST(r.startDate)} — {formatDateIST(r.endDate)}
                      </span>
                      <Badge tone="warning">{r.source}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                  All upcoming dates are currently open for booking!
                </div>
              )}
            </div>

            {/* Interactive Location Map */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <h2 className="mb-4 text-lg font-bold text-slate-900">Site Location Map</h2>
              <InteractiveMap
                hoardings={[hoarding]}
                center={[hoarding.longitude, hoarding.latitude]}
                zoom={13}
                heightClass="h-[320px]"
              />
            </div>

            {/* Verified Reviews */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <h2 className="text-lg font-bold text-slate-900">Verified Advertiser Reviews</h2>
              {hoarding.reviews && hoarding.reviews.length > 0 ? (
                <div className="mt-4 space-y-4">
                  {hoarding.reviews.map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{rev.advertiser.fullName}</span>
                        <span className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                        </span>
                      </div>
                      {rev.title && <p className="mt-1 text-xs font-semibold text-slate-800">{rev.title}</p>}
                      <p className="mt-1 text-xs text-slate-600">{rev.comment}</p>
                      {rev.ownerReply && (
                        <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
                          <strong className="text-slate-900">Owner Response:</strong> {rev.ownerReply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  No verified reviews yet. Advertisers with completed bookings can rate this site.
                </p>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Pricing, Enquiry, Instant Booking/Hold, Owner Profile */}
          <div className="space-y-6 lg:col-span-4">
            <div className="sticky top-24 space-y-6">
              <div id="enquire" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-3xl font-bold text-slate-900 tabular-nums">
                      {formatINR(hoarding.monthlyPrice)}
                    </span>
                    <span className="text-sm text-slate-500"> / month</span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Annual Contract Rate: <strong>{formatINR(hoarding.yearlyPrice)}</strong> / year
                </p>

                <button
                  type="button"
                  onClick={() => setShowEnquiry(true)}
                  className="mt-5 w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Enquire Now
                </button>

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Check Dates &amp; Request Booking
                  </h4>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-500">Start</label>
                      <input
                        type="date"
                        value={bookingDates.startDate}
                        onChange={(e) => setBookingDates({ ...bookingDates, startDate: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500">End</label>
                      <input
                        type="date"
                        value={bookingDates.endDate}
                        onChange={(e) => setBookingDates({ ...bookingDates, endDate: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={bookingBusy}
                      onClick={() => handleBookingOrHold('reserve')}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <BookmarkCheck className="h-3.5 w-3.5" /> Hold 48h
                    </button>
                    <button
                      type="button"
                      disabled={bookingBusy}
                      onClick={() => handleBookingOrHold('book')}
                      className="rounded-lg bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      Request Booking
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {hoarding.owner?.ownerProfile?.companyName || hoarding.owner?.fullName}
                    </p>
                    <p className="text-xs text-emerald-700 font-medium">Verified Hoarding Owner</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Hoardings */}
        {hoarding.similar && hoarding.similar.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl font-bold text-slate-900">Similar Hoardings Nearby</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {hoarding.similar.map((sim) => (
                <HoardingCard key={sim.id} hoarding={sim} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Mobile Sticky Enquiry Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-between border-t border-slate-200 bg-white px-4 py-3 shadow-elevated lg:hidden">
        <div>
          <p className="text-base font-bold text-slate-900 tabular-nums">{formatINR(hoarding.monthlyPrice)}</p>
          <p className="text-[11px] text-slate-500">per month</p>
        </div>
        <button
          type="button"
          onClick={() => setShowEnquiry(true)}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Enquire Now
        </button>
      </div>

      <Footer />
      <EnquiryModal hoarding={showEnquiry ? hoarding : null} onClose={() => setShowEnquiry(false)} />
    </div>
  );
}
