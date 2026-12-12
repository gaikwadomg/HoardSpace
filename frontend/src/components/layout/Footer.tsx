import React from 'react';
import Link from 'next/link';
import { MapPin, Mail, Phone } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                <MapPin className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-white">HoardSpace</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              India&apos;s centralized outdoor hoarding marketplace and contract lifecycle platform connecting verified media owners, brands, and operations teams.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Marketplace</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/explore" className="hover:text-white">Explore Map</Link></li>
              <li><Link href="/locations" className="hover:text-white">Popular Cities</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link href="/list-your-hoarding" className="hover:text-white">List Your Hoarding</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/about" className="hover:text-white">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact &amp; Sales</Link></li>
              <li><Link href="/login" className="hover:text-white">Client Login</Link></li>
              <li><Link href="/register" className="hover:text-white">Owner Onboarding</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Operations Desk</h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-400" />
                support@hoardspace.in
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-400" />
                +91 22 4890 1200
              </li>
              <li className="text-xs text-slate-500">
                Bandra Kurla Complex, Mumbai 400051 · Asia/Kolkata (IST)
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} HoardSpace Outdoor Technologies Pvt. Ltd. All rights reserved.</p>
          <p>PostGIS Geospatial Discovery · Automated Contract Lifecycle</p>
        </div>
      </div>
    </footer>
  );
}
