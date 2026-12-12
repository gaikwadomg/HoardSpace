'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  Map as MapIcon,
  List as ListIcon,
  X,
  RotateCcw,
} from 'lucide-react';
import { HOARDING_TYPES, LIGHTING_OPTIONS, MAJOR_INDIAN_CITIES } from '@hoardspace/shared';
import { Navbar } from '@/components/layout/Navbar';
import { HoardingCard } from '@/components/marketplace/HoardingCard';
import { InteractiveMap, MapBounds } from '@/components/marketplace/InteractiveMap';
import { EnquiryModal } from '@/components/marketplace/EnquiryModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { SHOWCASE_FALLBACK_HOARDINGS } from '@/lib/catalogPreview';
import type { HoardingItem } from '@/types/marketplace';

function ExploreContent() {
  const searchParams = useSearchParams();
  const [hoardings, setHoardings] = useState<HoardingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [enquiryTarget, setEnquiryTarget] = useState<HoardingItem | null>(null);
  const [boundsFilter, setBoundsFilter] = useState<MapBounds | null>(null);

  const [filters, setFilters] = useState({
    query: searchParams.get('query') || '',
    city: searchParams.get('city') || '',
    hoardingType: searchParams.get('hoardingType') || '',
    lightingStatus: '',
    minPrice: '',
    maxPrice: '',
    minWidth: '',
    minRating: '',
    availabilityStatus: '',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
    radiusKm: '',
    lat: '',
    lng: '',
  });

  const fetchHoardings = useCallback(
    async (bounds?: MapBounds | null) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([k, v]) => {
          if (v) params.set(k, v);
        });
        if (filters.radiusKm && !filters.lat && filters.city) {
          const matchedCity = MAJOR_INDIAN_CITIES.find(
            (c) => c.city.toLowerCase() === filters.city.toLowerCase()
          );
          if (matchedCity) {
            params.set('lat', String(matchedCity.lat));
            params.set('lng', String(matchedCity.lng));
          }
        }
        if (bounds) {
          params.set('north', String(bounds.north));
          params.set('south', String(bounds.south));
          params.set('east', String(bounds.east));
          params.set('west', String(bounds.west));
        }
        const res = await apiRequest<{ items: HoardingItem[] }>(
          `/hoardings?${params.toString()}`
        );
        setHoardings(res.items);
      } catch {
        const q = filters.query.toLowerCase();
        const filtered = SHOWCASE_FALLBACK_HOARDINGS.filter((h) => {
          if (filters.city && !h.city.toLowerCase().includes(filters.city.toLowerCase())) return false;
          if (filters.hoardingType && h.hoardingType !== filters.hoardingType) return false;
          if (filters.lightingStatus && h.lightingStatus !== filters.lightingStatus) return false;
          if (filters.minPrice && h.monthlyPrice < Number(filters.minPrice)) return false;
          if (filters.maxPrice && h.monthlyPrice > Number(filters.maxPrice)) return false;
          if (filters.minWidth && h.widthFt < Number(filters.minWidth)) return false;
          if (filters.minRating && h.averageRating < Number(filters.minRating)) return false;
          if (
            q &&
            !`${h.title} ${h.city} ${h.locality} ${h.pinCode} ${h.nearbyLandmarks}`
              .toLowerCase()
              .includes(q)
          ) {
            return false;
          }
          if (bounds) {
            if (
              h.latitude < bounds.south ||
              h.latitude > bounds.north ||
              h.longitude < bounds.west ||
              h.longitude > bounds.east
            ) {
              return false;
            }
          }
          return true;
        });
        setHoardings(filtered);
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    fetchHoardings(boundsFilter);
  }, [fetchHoardings, boundsFilter]);

  const resetFilters = () => {
    setFilters({
      query: '',
      city: '',
      hoardingType: '',
      lightingStatus: '',
      minPrice: '',
      maxPrice: '',
      minWidth: '',
      minRating: '',
      availabilityStatus: '',
      startDate: '',
      endDate: '',
      radiusKm: '',
      lat: '',
      lng: '',
    });
    setBoundsFilter(null);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />

      {/* Top Search & Filter Toolbar */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:max-w-xs">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={filters.query}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                placeholder="City, locality, PIN, landmark..."
                className="w-full bg-transparent text-sm text-slate-900 focus:outline-none"
              />
            </div>

            <select
              value={filters.city}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="">All Cities</option>
              {MAJOR_INDIAN_CITIES.map((c) => (
                <option key={c.city} value={c.city}>
                  {c.city}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="hidden rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 md:block"
              title="Campaign Start Date"
            />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="hidden rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 md:block"
              title="Campaign End Date"
            />

            <button
              type="button"
              onClick={() => setShowFilters((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {hoardings.length} hoarding{hoardings.length === 1 ? '' : 's'} matched
            </span>
            {/* Mobile Map/List Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold ${
                  mobileView === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <ListIcon className="h-3.5 w-3.5" /> List
              </button>
              <button
                type="button"
                onClick={() => setMobileView('map')}
                className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold ${
                  mobileView === 'map' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" /> Map
              </button>
            </div>
          </div>
        </div>

        {/* Expandable Advanced Filter Bar */}
        {showFilters && (
          <div className="mx-auto mt-3 grid max-w-[1600px] grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-4 lg:grid-cols-7">
            <select
              value={filters.hoardingType}
              onChange={(e) => setFilters({ ...filters, hoardingType: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">All Formats</option>
              {HOARDING_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              value={filters.lightingStatus}
              onChange={(e) => setFilters({ ...filters, lightingStatus: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">All Lighting</option>
              {LIGHTING_OPTIONS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>

            <input
              type="number"
              placeholder="Min ₹ / month"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="Max ₹ / month"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="number"
              placeholder="Min Width (ft)"
              value={filters.minWidth}
              onChange={(e) => setFilters({ ...filters, minWidth: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <select
              value={filters.minRating}
              onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">Any Rating</option>
              <option value="4.5">4.5★ &amp; above</option>
              <option value="4">4.0★ &amp; above</option>
            </select>
            <select
              value={filters.availabilityStatus}
              onChange={(e) => setFilters({ ...filters, availabilityStatus: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">All Availability</option>
              <option value="AVAILABLE">Available Only</option>
              <option value="OCCUPIED">Currently Occupied</option>
            </select>
            <select
              value={filters.radiusKm}
              onChange={(e) => setFilters({ ...filters, radiusKm: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">Any Radius</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
              <option value="50">Within 50 km</option>
            </select>
          </div>
        )}
      </div>

      {/* Split Screen Desktop: Listings Left, Interactive Map Right */}
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 lg:grid-cols-12">
        <div
          className={`p-4 sm:p-6 lg:col-span-6 lg:h-[calc(100vh-132px)] lg:overflow-y-auto ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          {boundsFilter && (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
              <span>Filtering by visible map area</span>
              <button
                type="button"
                onClick={() => setBoundsFilter(null)}
                className="inline-flex items-center gap-1 font-semibold hover:underline"
              >
                <X className="h-3.5 w-3.5" /> Clear area
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : hoardings.length === 0 ? (
            <EmptyState
              title="No matching hoardings found"
              description="Try widening your budget range, clearing date filters, or resetting the map area."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {hoardings.map((item) => (
                <HoardingCard
                  key={item.id}
                  hoarding={item}
                  highlighted={selectedId === item.id}
                  onMouseEnter={() => setSelectedId(item.id)}
                  onMouseLeave={() => setSelectedId(null)}
                  onEnquire={setEnquiryTarget}
                />
              ))}
            </div>
          )}
        </div>

        <div
          className={`p-4 lg:col-span-6 lg:h-[calc(100vh-132px)] lg:p-4 ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <InteractiveMap
            hoardings={hoardings}
            selectedId={selectedId}
            onSelectHoarding={setSelectedId}
            onSearchBounds={(b) => setBoundsFilter(b)}
            heightClass="h-[75vh] lg:h-full"
          />
        </div>
      </div>

      <EnquiryModal hoarding={enquiryTarget} onClose={() => setEnquiryTarget(null)} />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading map discovery...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
