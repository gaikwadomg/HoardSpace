'use client';

import React, { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useToast } from '@/components/ui/Toast';
import { Mail, Phone, MapPin } from 'lucide-react';

export default function ContactPage() {
  const { showToast } = useToast();
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    showToast('Message received by HoardSpace Desk', 'success');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Contact Operations Desk</h1>
            <p className="mt-2 text-sm text-slate-600">
              Reach out for enterprise OOH media buying, owner onboarding assistance, or custom API integrations.
            </p>
            <div className="mt-8 space-y-4 text-sm text-slate-700">
              <p className="flex items-center gap-3"><Mail className="h-4 w-4 text-blue-600" /> support@hoardspace.in</p>
              <p className="flex items-center gap-3"><Phone className="h-4 w-4 text-blue-600" /> +91 22 4890 1200</p>
              <p className="flex items-center gap-3"><MapPin className="h-4 w-4 text-blue-600" /> Bandra Kurla Complex, Mumbai 400051</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            {sent ? (
              <div className="py-10 text-center">
                <h3 className="text-lg font-bold text-slate-900">Thank you for contacting us</h3>
                <p className="mt-1 text-sm text-slate-600">Our Mumbai operations desk will respond within 1 business day.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Name</label>
                  <input required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Work Email</label>
                  <input type="email" required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Message</label>
                  <textarea required rows={4} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <button type="submit" className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
