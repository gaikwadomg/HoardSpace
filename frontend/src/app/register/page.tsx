'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building2, Megaphone } from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { useToast } from '@/components/ui/Toast';
import { Navbar } from '@/components/layout/Navbar';

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { register } = useAuth();
  const { showToast } = useToast();

  const initialRole = params.get('role') === 'OWNER' ? 'OWNER' : 'ADVERTISER';
  const [role, setRole] = useState<'OWNER' | 'ADVERTISER'>(initialRole);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    companyName: '',
    gstNumber: '',
    city: '',
    state: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register({ ...form, role });
      showToast('Account created successfully', 'success');
      router.push(user.role === 'OWNER' ? '/dashboard/owner' : '/dashboard/advertiser');
    } catch (err) {
      showToast('Registration failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-elevated">
        <h1 className="text-2xl font-bold text-slate-900">Create your HoardSpace Account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose your account type to explore hoardings or list outdoor media spaces.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('ADVERTISER')}
            className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition ${
              role === 'ADVERTISER'
                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-100'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Megaphone className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-bold text-slate-900">Advertiser / Brand</span>
            <span className="text-xs text-slate-500">Discover, enquire &amp; book hoardings</span>
          </button>

          <button
            type="button"
            onClick={() => setRole('OWNER')}
            className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition ${
              role === 'OWNER'
                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-100'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Building2 className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-bold text-slate-900">Hoarding Owner</span>
            <span className="text-xs text-slate-500">List sites, manage contracts &amp; revenue</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Full Name</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Company / Agency Name</label>
              <input
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Business Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Phone</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">State</label>
              <input
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">GSTIN (Optional)</label>
              <input
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Creating account...' : `Register as ${role === 'OWNER' ? 'Hoarding Owner' : 'Advertiser'}`}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar />
      <Suspense fallback={<div className="p-8 text-sm">Loading...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
