import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">About HoardSpace</h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          HoardSpace was engineered to modernize India&apos;s outdoor advertising ecosystem by unifying geospatial media discovery, conflict-free booking workflows, and automated contract lifecycle management into one commercial SaaS platform.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {[
            { label: 'Core Engine', val: 'PostGIS + Prisma' },
            { label: 'Automation', val: 'BullMQ + Resend' },
            { label: 'Coverage', val: 'Pan-India Corridors' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase text-slate-500">{stat.label}</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{stat.val}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
