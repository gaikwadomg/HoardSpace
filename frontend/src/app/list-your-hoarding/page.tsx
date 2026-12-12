import Link from 'next/link';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function ListYourHoardingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              For Outdoor Media Owners
            </span>
            <h1 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              Monetize Your Hoarding Inventory &amp; Automate Renewals
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Join India&apos;s verified OOH network. Showcase GPS-pinned structures to national brands, manage signed contracts, and receive automated renewal reminders before any site sits vacant.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                'Isolated owner dashboard with strict data privacy',
                'Multi-image gallery, GPS pin placement & permit verification',
                'Automated 90 / 60 / 30 / 7-day contract expiry alerts',
                'Transparent enquiry, booking & payment ledger',
              ].map((pt) => (
                <li key={pt} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/register?role=OWNER"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Register as Hoarding Owner <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div>
            <img
              src="/images/hoardings/unipole-highway.jpg"
              alt="Outdoor highway unipole"
              className="rounded-2xl border border-slate-200 shadow-elevated"
            />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
