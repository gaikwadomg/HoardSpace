'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  MapPin,
  Calendar,
  ShieldCheck,
  TrendingUp,
  BellRing,
  CheckCircle2,
  Building2,
  ArrowRight,
  ChevronDown,
  Layers,
  Zap,
  FileCheck2,
  Compass,
} from 'lucide-react';
import { HOARDING_TYPES, MAJOR_INDIAN_CITIES } from '@hoardspace/shared';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { HoardingCard } from '@/components/marketplace/HoardingCard';
import { InteractiveMap } from '@/components/marketplace/InteractiveMap';
import { EnquiryModal } from '@/components/marketplace/EnquiryModal';
import { apiRequest } from '@/lib/api';
import { SHOWCASE_FALLBACK_HOARDINGS } from '@/lib/catalogPreview';
import type { HoardingItem } from '@/types/marketplace';

const FAQS = [
  {
    q: 'How is hoarding availability calculated for future campaign dates?',
    a: 'HoardSpace checks real-time active contracts, confirmed bookings, and active reservation holds in PostgreSQL. A hoarding occupied today can still be reserved for upcoming months with zero date conflicts.',
  },
  {
    q: 'How do automated contract expiry reminders work?',
    a: 'Our BullMQ scheduler evaluates every active contract daily in Asia/Kolkata (IST) and sends branded Resend email alerts at 90, 60, 30, and 7 days prior to expiry—simultaneously to the advertiser, hoarding owner, and administrator.',
  },
  {
    q: 'Are hoarding owners and municipal permits verified?',
    a: 'Yes. Every media owner completes GST/KYC verification and uploads municipal outdoor advertising permits before their listings appear in the public marketplace.',
  },
  {
    q: 'Can media owners manage their own pricing, photos, and contracts?',
    a: 'Yes. Owners receive an isolated dashboard to list sites with GPS coordinates, upload multiple photographs, track enquiries, upload signed contract PDFs, and monitor monthly revenue.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [hoardings, setHoardings] = useState<HoardingItem[]>(SHOWCASE_FALLBACK_HOARDINGS);
  const [enquiryTarget, setEnquiryTarget] = useState<HoardingItem | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ items: HoardingItem[] }>('/hoardings?limit=12')
      .then((res) => {
        if (res.items && res.items.length > 0) {
          setHoardings(res.items);
        }
      })
      .catch(() => {
        // Retain showcase preview when backend server is not yet running locally
      });
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('query', searchQuery.trim());
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    router.push(`/explore?${params.toString()}`);
  };

  const featured = hoardings.filter((h) => h.isFeatured).slice(0, 3);
  const recent = hoardings.slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />

      {/* 1. HERO & PROMINENT SEARCH */}
      <section className="relative overflow-hidden bg-navy-900">
        <div className="absolute inset-0">
          <img
            src="/images/hoardings/hero-billboard.jpg"
            alt="Illuminated outdoor highway hoarding in Mumbai"
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-navy-950/80 via-navy-900/75 to-navy-900" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
              <Compass className="h-3.5 w-3.5" />
              India&apos;s Outdoor Advertising &amp; Contract Intelligence Platform
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
              Find the Perfect Space for Your Next Big Campaign.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Discover verified billboards, unipoles, rooftop structures, and digital LED screens across major Indian corridors. Check real-time date availability, enquire directly, and automate contract renewals.
            </p>
          </div>

          <form
            onSubmit={handleHeroSearch}
            className="mt-10 rounded-2xl border border-white/15 bg-white p-3 shadow-elevated sm:p-4"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-5">
                <label className="block px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Location, Landmark, or PIN
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Mumbai, Bandra, MG Road, 400051..."
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Campaign Start
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-transparent text-sm text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Campaign End
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-transparent text-sm text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-end md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>
            </div>
          </form>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              PostGIS Spatial Map Search
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Conflict-Free Date Availability
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              90 / 60 / 30 / 7-Day Automated Renewal Alerts
            </span>
          </div>
        </div>
      </section>

      {/* 2. POPULAR ADVERTISING LOCATIONS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Popular Advertising Locations
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Explore high-traffic commercial corridors and expressways across top metros.
            </p>
          </div>
          <Link
            href="/locations"
            className="hidden items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 sm:inline-flex"
          >
            All locations <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {MAJOR_INDIAN_CITIES.slice(0, 6).map((loc) => (
            <Link
              key={loc.city}
              href={`/explore?city=${encodeURIComponent(loc.city)}`}
              className="group rounded-xl border border-slate-200 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-elevated"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <MapPin className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{loc.city}</h3>
              <p className="text-xs text-slate-500">{loc.state}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. FEATURED HOARDINGS */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Featured Hoardings
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Flagship sites with verified municipal permits and premier traffic visibility.
              </p>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View map <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((item) => (
              <HoardingCard key={item.id} hoarding={item} onEnquire={setEnquiryTarget} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. RECENTLY ADDED HOARDINGS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Recently Added Inventory
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Freshly approved outdoor structures ready for upcoming brand campaigns.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {recent.map((item) => (
            <HoardingCard key={item.id} hoarding={item} onEnquire={setEnquiryTarget} />
          ))}
        </div>
      </section>

      {/* 5. EXPLORE BY HOARDING TYPE */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Explore by Hoarding Format
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Select the exact outdoor media structure aligned with your campaign objective.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOARDING_TYPES.map((type) => (
              <Link
                key={type.value}
                href={`/explore?hoardingType=${type.value}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 transition hover:border-blue-400 hover:bg-white hover:shadow-card"
              >
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
                    <Layers className="h-4 w-4 text-blue-400" />
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-slate-900">{type.label}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{type.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                  Browse {type.label} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. INTERACTIVE MAP PREVIEW */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Interactive Location Discovery
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Click any price pin to inspect dimensions, lighting, and monthly rental rates.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            Open Full Map Explorer
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          <InteractiveMap
            hoardings={hoardings}
            selectedId={selectedMapId}
            onSelectHoarding={setSelectedMapId}
            heightClass="h-[420px]"
          />
        </div>
      </section>

      {/* 7. HOW THE PLATFORM WORKS */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How HoardSpace Works
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              From map discovery to signed contract execution and renewal monitoring.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Search & Filter on Map',
                desc: 'Filter by city, locality, PIN code, radius, dimensions, budget, and campaign dates.',
                icon: <Search className="h-5 w-5" />,
              },
              {
                step: '02',
                title: 'Submit Enquiry or Hold',
                desc: 'Send campaign requirements directly or place a temporary conflict-free reservation hold.',
                icon: <Zap className="h-5 w-5" />,
              },
              {
                step: '03',
                title: 'Execute Verified Contract',
                desc: 'Sign and archive PDF agreements with transparent monthly pricing, deposits, and payment tracking.',
                icon: <FileCheck2 className="h-5 w-5" />,
              },
              {
                step: '04',
                title: 'Automated Expiry Alerts',
                desc: 'Receive 90/60/30/7-day renewal countdown notifications across all stakeholders.',
                icon: <BellRing className="h-5 w-5" />,
              },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
                    {item.icon}
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-400">{item.step}</span>
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8 & 9. BENEFITS FOR ADVERTISERS & OWNERS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              For Advertisers &amp; Media Buyers
            </span>
            <h3 className="mt-2 text-2xl font-bold text-slate-900">
              Book prime outdoor media with full transparency
            </h3>
            <ul className="mt-6 space-y-3 text-sm text-slate-600">
              {[
                'Real-time date availability checked against live contracts and bookings',
                'Verified dimensions, traffic visibility metrics, and municipal permit details',
                'Centralized dashboard for enquiries, contracts, invoices, and saved sites',
                'Verified post-campaign reviews from real advertisers',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/explore"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Browse Marketplace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-navy-900 p-8 text-white shadow-card">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
              For Hoarding Owners &amp; Agencies
            </span>
            <h3 className="mt-2 text-2xl font-bold">
              Maximize occupancy and never miss a renewal window
            </h3>
            <ul className="mt-6 space-y-3 text-sm text-slate-300">
              {[
                'Isolated owner workspace to manage inventory, GPS pins, and photos',
                'Automated 90/60/30/7-day expiry reminders so sites stay occupied',
                'Secure vault for signed contract PDFs and payment collection logs',
                'Direct enquiries from verified corporate brands across India',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/register?role=OWNER"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-100"
            >
              Register as Hoarding Owner <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 10. VERIFIED OWNER SECTION */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Verified Partner Network
              </div>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Every hoarding owner passes GST, identity &amp; permit verification
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                No phantom listings or unverified brokers. Our compliance team verifies business registration, municipal structure permissions, and site ownership before any site goes live.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">100%</div>
                  <div className="text-xs text-slate-500">KYC &amp; Permit Checked</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">Asia/Kolkata</div>
                  <div className="text-xs text-slate-500">Automated Daily Monitoring</div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:col-span-6">
              <img
                src="/images/hoardings/unipole-highway.jpg"
                alt="Highway unipole hoarding"
                className="h-52 w-full rounded-xl object-cover shadow-card"
              />
              <img
                src="/images/hoardings/digital-led.jpg"
                alt="Digital LED billboard"
                className="h-52 w-full rounded-xl object-cover shadow-card"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 11. TESTIMONIALS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Trusted by Leading Media Owners &amp; Brand Teams
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              quote:
                'We eliminated spreadsheet contract tracking completely. The 90-day renewal alerts alone improved our annual retention across 45 Mumbai sites.',
              name: 'Rajesh Kulkarni',
              role: 'Director, Skyline Outdoor Media',
            },
            {
              quote:
                'Checking exact date availability on the map before pitching our retail launch saved our media planning team days of back-and-forth calls.',
              name: 'Siddharth Mehta',
              role: 'VP Brand Marketing, Apex Retail',
            },
            {
              quote:
                'Having PDF contracts, payment logs, and owner KYC in one auditable dashboard makes multi-city OOH operations effortless.',
              name: 'Ananya Rao',
              role: 'Managing Partner, MetroDisplay Networks',
            },
          ].map((t) => (
            <div key={t.name} className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
              <p className="text-sm leading-relaxed text-slate-700">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 12. FREQUENTLY ASKED QUESTIONS */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-200 bg-white px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 13. CTA TO LIST ADVERTISING SPACES */}
      <section className="bg-blue-600 py-16 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Own Outdoor Advertising Spaces? List Them on HoardSpace.
            </h2>
            <p className="mt-2 text-sm text-blue-100 sm:text-base">
              Get discovered by top regional and national advertisers, automate renewal workflows, and manage every contract in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register?role=OWNER"
              className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-50"
            >
              List Your Hoarding
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-blue-400 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Talk to Enterprise Sales
            </Link>
          </div>
        </div>
      </section>

      {/* 14. PROFESSIONAL FOOTER */}
      <Footer />

      <EnquiryModal hoarding={enquiryTarget} onClose={() => setEnquiryTarget(null)} />
    </div>
  );
}
