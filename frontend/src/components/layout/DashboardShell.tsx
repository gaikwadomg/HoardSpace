'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MapPin,
  FileText,
  CalendarDays,
  MessageSquare,
  CalendarCheck,
  CreditCard,
  Star,
  Mail,
  BarChart3,
  Settings,
  ShieldCheck,
  Users,
  Heart,
  Menu,
  X,
  LogOut,
  PlusCircle,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const ADMIN_NAV: NavItem[] = [
  { href: '/dashboard/admin', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/dashboard/admin/users', label: 'Users & Owners', icon: <Users className="h-4 w-4" /> },
  { href: '/dashboard/admin/hoardings', label: 'Hoarding Inventory', icon: <MapPin className="h-4 w-4" /> },
  { href: '/dashboard/admin/contracts', label: 'Contracts', icon: <FileText className="h-4 w-4" /> },
  { href: '/dashboard/admin/contracts/calendar', label: 'Expiry Calendar', icon: <CalendarDays className="h-4 w-4" /> },
  { href: '/dashboard/admin/enquiries', label: 'Enquiries', icon: <MessageSquare className="h-4 w-4" /> },
  { href: '/dashboard/admin/bookings', label: 'Bookings', icon: <CalendarCheck className="h-4 w-4" /> },
  { href: '/dashboard/admin/payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
  { href: '/dashboard/admin/notifications', label: 'Email & Alerts', icon: <Mail className="h-4 w-4" /> },
  { href: '/dashboard/admin/reviews', label: 'Reviews', icon: <Star className="h-4 w-4" /> },
  { href: '/dashboard/admin/reports', label: 'Reports', icon: <BarChart3 className="h-4 w-4" /> },
  { href: '/dashboard/admin/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  { href: '/dashboard/admin/audit-logs', label: 'Audit Logs', icon: <ShieldCheck className="h-4 w-4" /> },
];

const OWNER_NAV: NavItem[] = [
  { href: '/dashboard/owner', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/dashboard/owner/hoardings', label: 'My Hoardings', icon: <MapPin className="h-4 w-4" /> },
  { href: '/dashboard/owner/hoardings/new', label: 'Add Hoarding', icon: <PlusCircle className="h-4 w-4" /> },
  { href: '/dashboard/owner/contracts', label: 'Contracts', icon: <FileText className="h-4 w-4" /> },
  { href: '/dashboard/owner/calendar', label: 'Expiry Calendar', icon: <CalendarDays className="h-4 w-4" /> },
  { href: '/dashboard/owner/enquiries', label: 'Enquiries', icon: <MessageSquare className="h-4 w-4" /> },
  { href: '/dashboard/owner/bookings', label: 'Bookings', icon: <CalendarCheck className="h-4 w-4" /> },
  { href: '/dashboard/owner/payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
  { href: '/dashboard/owner/reviews', label: 'Reviews', icon: <Star className="h-4 w-4" /> },
  { href: '/dashboard/owner/profile', label: 'Business Profile', icon: <Users className="h-4 w-4" /> },
];

const ADVERTISER_NAV: NavItem[] = [
  { href: '/dashboard/advertiser', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/dashboard/advertiser/enquiries', label: 'My Enquiries', icon: <MessageSquare className="h-4 w-4" /> },
  { href: '/dashboard/advertiser/bookings', label: 'My Bookings', icon: <CalendarCheck className="h-4 w-4" /> },
  { href: '/dashboard/advertiser/contracts', label: 'My Contracts', icon: <FileText className="h-4 w-4" /> },
  { href: '/dashboard/advertiser/saved', label: 'Saved Hoardings', icon: <Heart className="h-4 w-4" /> },
];

export function DashboardShell({
  role,
  title,
  subtitle,
  actions,
  children,
}: {
  role: 'ADMIN' | 'OWNER' | 'ADVERTISER';
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const navItems = role === 'ADMIN' ? ADMIN_NAV : role === 'OWNER' ? OWNER_NAV : ADVERTISER_NAV;

  if (!loading && (!user || (user.role !== role && user.role !== 'ADMIN'))) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-card">
          <ShieldCheck className="mx-auto h-10 w-10 text-blue-600" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">Sign in required</h2>
          <p className="mt-1 text-sm text-slate-600">
            Please log in with a {role} account to access this workspace.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Go to Login
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop / Tablet Collapsible Navy Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col bg-navy-900 text-slate-300 transition-all duration-200 md:flex',
          collapsed ? 'w-20' : 'w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <MapPin className="h-4 w-4" />
            </div>
            {!collapsed && <span className="text-base font-bold text-white">HoardSpace</span>}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                )}
              >
                <span className="shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 space-y-1">
          <Link
            href="/explore"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-navy-800 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Public Marketplace</span>}
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/login');
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-navy-800 hover:text-red-300"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
              {subtitle && <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            {user && (
              <div className="hidden items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-slate-800 leading-none">{user.fullName}</p>
                  <p className="text-[10px] text-slate-500">{user.role}</p>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative flex w-72 flex-col bg-navy-900 text-slate-200">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <span className="text-base font-bold text-white">HoardSpace {role}</span>
              <button type="button" onClick={() => setMobileOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                    pathname === item.href
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-navy-800'
                  )}
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Mobile Bottom Quick Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white py-2 md:hidden">
        {navItems.slice(0, 4).map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-2 py-1 text-[10px] font-medium',
                active ? 'text-blue-600' : 'text-slate-500'
              )}
            >
              {item.icon}
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
