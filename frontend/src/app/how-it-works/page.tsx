import Link from 'next/link';
import { Search, FileCheck2, BellRing, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">How HoardSpace Works</h1>
        <p className="mt-2 text-sm text-slate-600">
          Built to connect media owners, brands, and operations teams on a single auditable platform.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[
            {
              icon: <Search className="h-6 w-6 text-blue-600" />,
              title: '1. Geospatial Discovery & Availability',
              desc: 'Advertisers filter hoardings by city, locality, PIN, radius, dimensions, lighting, and campaign dates powered by PostGIS and real booking overlap checks.',
            },
            {
              icon: <ShieldCheck className="h-6 w-6 text-emerald-600" />,
              title: '2. Verified Owners & Permits',
              desc: 'Hoarding owners complete business KYC and upload municipal permits before listings go live.',
            },
            {
              icon: <FileCheck2 className="h-6 w-6 text-blue-600" />,
              title: '3. Contracts, PDFs & Payments',
              desc: 'Administrators execute contracts, upload signed PDFs to private encrypted storage, and log manual or Razorpay-ready payments.',
            },
            {
              icon: <BellRing className="h-6 w-6 text-amber-600" />,
              title: '4. Automated Expiry & Renewal Chain',
              desc: 'BullMQ triggers 90/60/30/7-day alerts in Asia/Kolkata timezone and preserves full contract history across every renewal.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
              {item.icon}
              <h2 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-4">
          <Link href="/explore" className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
            Explore Hoardings
          </Link>
          <Link href="/register" className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800">
            Get Started
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
