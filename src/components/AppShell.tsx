
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Home,
  Layers,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Plus,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useCivic } from './CivicProvider';
import { formatRoleLabel, isStaffRole } from '@/lib/auth-helpers';
import { districts } from '@/lib/karnataka-data';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function AppShell({
  children,
  title,
  subtitle,
  action,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    auth,
    notifications,
    selectedDistrict,
    setSelectedDistrict,
    switchDemoWorkspace,
    signOut,
  } = useCivic();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const staff = isStaffRole(auth.role);

  const primaryNav: NavItem[] = [
    { href: '/', label: 'Overview', icon: Home },
    { href: '/citizen/report', label: 'Report an issue', icon: Plus },
    { href: '/citizen/complaints', label: 'Track complaints', icon: ClipboardList },
    { href: '/map', label: 'Karnataka issue map', icon: MapIcon },
    {
      href: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { href: '/analytics', label: 'Analytics', icon: BarChart3 },
    { href: '/citizen/profile', label: 'My profile', icon: UserCircle },
  ];

  const adminNav: NavItem[] = [
    { href: '/admin', label: 'Admin dashboard', icon: ShieldCheck },
    { href: '/admin/complaints', label: 'Manage complaints', icon: ClipboardList },
    { href: '/admin/departments', label: 'Departments', icon: Building2 },
    { href: '/admin/officers', label: 'Officers', icon: UserCheck },
    { href: '/admin/citizens', label: 'Citizens', icon: Users },
    { href: '/admin/logs', label: 'Logs & overdue', icon: Activity },
  ];

  const activeLabel =
    [...primaryNav, ...adminNav].find((n) =>
      n.href === '/' || n.href === '/admin'
        ? pathname === n.href
        : pathname.startsWith(n.href)
    )?.label || (pathname === '/help' ? 'Help center' : 'Workspace');

  const initials = (auth.profile?.full_name || 'CC')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-[#f6f8fa] text-[#172b3a]">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-90 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-100 flex w-[260px] flex-col border-r border-slate-200 bg-white px-4 pb-4 pt-6 transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-2.5 px-2 pb-5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#087e78] text-white shadow-[0_5px_12px_rgba(8,126,120,0.25)]">
            <Layers className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <Link href="/" className="font-display text-lg font-extrabold tracking-tight text-[#172b3a]">
              Civic<span className="text-[#087e78]">Connect</span>
            </Link>
            <small className="block text-[9px] font-bold tracking-[1.3px] text-slate-400">
              PUBLIC GRIEVANCE PORTAL
            </small>
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-slate-500 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Workspace indicator */}
        <div className="mb-5 flex items-center gap-2.5 rounded-xl bg-[#f4f8f7] px-3 py-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#10a58e] shadow-[0_0_0_3px_rgba(16,165,142,0.16)]" />
          <div className="min-w-0 flex-1">
            <b className="block truncate text-xs font-bold text-[#172b3a]">
              {staff ? 'Administrator portal' : 'Citizen portal'}
            </b>
            <small className="block truncate text-[11px] text-slate-500">
              {selectedDistrict} · Karnataka
            </small>
          </div>
          {auth.isDemoMode && (
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="rounded-md bg-white px-2 py-1 text-[10px] font-bold text-[#087e78] shadow-xs"
              title="Switch local preview workspace"
            >
              Demo
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto pr-0.5">
          <div className="px-2.5 pb-2 text-[10px] font-extrabold tracking-[1.4px] text-slate-400">
            CITIZEN &amp; PUBLIC
          </div>
          <nav className="space-y-0.5" aria-label="Primary navigation">
            {primaryNav.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#eaf5f3] font-bold text-[#087e78]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#087e78]'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 h-5 w-1 rounded-r bg-[#087e78]" />
                  )}
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {staff && (
            <>
              <div className="mt-5 px-2.5 pb-2 text-[10px] font-extrabold tracking-[1.4px] text-slate-400">
                ADMINISTRATION
              </div>
              <nav className="space-y-0.5" aria-label="Administrator navigation">
                {adminNav.map((item) => {
                  const active =
                    item.href === '/admin'
                      ? pathname === '/admin'
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#eaf5f3] font-bold text-[#087e78]'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-[#087e78]'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 h-5 w-1 rounded-r bg-[#087e78]" />
                      )}
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1 truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </>
          )}
        </div>

        <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
          <Link
            href="/help"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#f6f9f8] px-3 py-2.5 text-xs font-semibold text-slate-700 hover:border-[#087e78]/40 hover:text-[#087e78]"
          >
            <CircleHelp className="h-4 w-4 text-[#087e78]" />
            <span className="flex-1">Help &amp; guidelines</span>
          </Link>

          {auth.profile ? (
            <div className="flex items-center gap-2.5 px-1">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#dcefeb] text-xs font-extrabold text-[#087e78]">
                {initials || 'CC'}
              </div>
              <div className="min-w-0 flex-1">
                <b className="block truncate text-xs font-bold text-[#172b3a]">
                  {auth.profile.full_name || 'Civic User'}
                </b>
                <small className="block truncate text-[10px] text-slate-500">
                  {formatRoleLabel(auth.role)}
                </small>
              </div>
              {auth.isLiveMode ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:text-rose-600"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDemoModalOpen(true)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:border-[#087e78] hover:text-[#087e78]"
                >
                  Switch
                </button>
              )}
            </div>
          ) : (
            <div className="flex gap-2">
              <Link
                href="/auth/login"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#087e78] px-3 py-2 text-xs font-bold text-white hover:bg-[#066a65]"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign in
              </Link>
              <Link
                href="/auth/register"
                className="flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#087e78]"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-50 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs text-slate-400">
              Workspace <span className="px-1.5">/</span>{' '}
              <b className="font-bold text-slate-700">{activeLabel}</b>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 sm:flex">
              <MapPin className="h-3.5 w-3.5 text-[#087e78]" />
              <select
                aria-label="Active district filter"
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-700 outline-none"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d} district
                  </option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </div>

            <Link
              href="/notifications"
              className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#087e78]/40 hover:text-[#087e78]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
              )}
            </Link>

            {auth.profile ? (
              <Link
                href="/citizen/profile"
                className="grid h-9 w-9 place-items-center rounded-full bg-[#173b4c] text-xs font-extrabold text-white"
                title={auth.profile.full_name}
              >
                {initials || 'CC'}
              </Link>
            ) : (
              <Link
                href="/auth/login"
                className="rounded-lg bg-[#087e78] px-3 py-2 text-xs font-bold text-white hover:bg-[#066a65]"
              >
                Sign in
              </Link>
            )}
          </div>
        </header>

        {/* Local preview mode banner (only when Supabase is not configured) */}
        {auth.isDemoMode && (
          <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-900 lg:px-8">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2">
              <span>
                <b>Local Preview Mode:</b> Supabase credentials are not configured in{' '}
                <code>.env.local</code>, so data is stored locally in your browser.
              </span>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="font-bold text-[#087e78] underline"
              >
                Switch preview role
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-[1400px] px-4 py-6 lg:px-8">
          {(title || action) && (
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-1.5 flex items-center gap-2 text-[10px] font-extrabold tracking-[1.4px] text-[#0b8b81]">
                  <span className="h-2 w-2 rounded-full bg-[#10a58e]" />
                  KARNATAKA CIVIC SERVICES
                </div>
                {title && (
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#172b3a]">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
                )}
              </div>
              {action && <div>{action}</div>}
            </div>
          )}

          {children}

          <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-400 sm:flex-row">
            <span>© 2026 CivicConnect · Academic Public Grievance Platform</span>
            <span>
              Primary focus: <b className="text-slate-600">Raichur District</b> · All 31 Districts of Karnataka
            </span>
          </footer>
        </main>
      </div>

      {/* Demo Workspace Modal (Strictly unavailable in live Supabase mode) */}
      {auth.isDemoMode && demoModalOpen && (
        <div
          className="fixed inset-0 z-250 flex items-center justify-center bg-[#142d3c]/50 p-4"
          onClick={() => setDemoModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-extrabold tracking-[1.4px] text-[#087e78]">
                  LOCAL ACADEMIC PREVIEW
                </span>
                <h2 className="mt-1 font-display text-lg font-extrabold text-[#172b3a]">
                  Switch preview role
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Preview Citizen, Field Officer, Department Admin, or Super Admin views locally. In production with Supabase enabled, this switcher is disabled and real RBAC is enforced.
            </p>
            <div className="mt-4 space-y-2.5">
              {[
                {
                  role: 'citizen' as const,
                  title: 'Citizen Preview',
                  desc: 'Submit complaints, vote, comment & give feedback',
                },
                {
                  role: 'officer' as const,
                  title: 'Field Officer Preview',
                  desc: 'View assigned issues and update field progress',
                },
                {
                  role: 'department_admin' as const,
                  title: 'Department Admin Preview',
                  desc: 'Assign officers and verify department resolutions',
                },
                {
                  role: 'super_admin' as const,
                  title: 'Super Administrator Preview',
                  desc: 'Full analytics, departments, officers & audit logs',
                },
              ].map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => {
                    switchDemoWorkspace(item.role);
                    setDemoModalOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#087e78] hover:bg-[#f4faf9]"
                >
                  <div>
                    <b className="block text-xs font-bold text-[#172b3a]">
                      {item.title}
                    </b>
                    <small className="text-[11px] text-slate-500">{item.desc}</small>
                  </div>
                  <span className="rounded-md bg-[#eaf5f3] px-2.5 py-1 text-[11px] font-bold text-[#087e78]">
                    Select
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}