import Link from 'next/link';
import { MapPin, ArrowRight } from 'lucide-react';
import { MAJOR_INDIAN_CITIES } from '@hoardspace/shared';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function LocationsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Outdoor Advertising Locations Across India</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Select a metropolitan market to inspect live billboard, unipole, rooftop, and digital LED availability.
        </p>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MAJOR_INDIAN_CITIES.map((city) => (
            <Link
              key={city.city}
              href={`/explore?city=${encodeURIComponent(city.city)}`}
              className="group rounded-xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-elevated"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <MapPin className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">{city.city}</h2>
              <p className="text-xs text-slate-500">{city.state}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                Explore {city.city} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
