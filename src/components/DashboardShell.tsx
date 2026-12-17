'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FlaskConical,
  CalendarCheck2,
  ShoppingBag,
  PackageCheck,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'الرئيسية', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/labs', label: 'المعامل', icon: FlaskConical, exact: false },
  { href: '/dashboard/lab-bookings', label: 'حجوزات المعامل', icon: CalendarCheck2, exact: false },
  { href: '/dashboard/care-store', label: 'متجر العناية', icon: ShoppingBag, exact: false },
  { href: '/dashboard/care-orders', label: 'طلبات المتجر', icon: PackageCheck, exact: false },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F4FC] gap-3">
        <div className="h-11 w-11 rounded-full border-4 border-purple-200 border-t-[#5405BA] animate-spin" />
        <p className="text-sm font-semibold text-gray-500">جاري التحقق من الجلسة...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const isActiveLink = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const currentNav =
    NAV_ITEMS.find((item) => isActiveLink(item.href, item.exact)) || NAV_ITEMS[0];

  const adminName = user?.name || user?.fullName || 'مدير النظام';
  const adminInitial = adminName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F7F4FC]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1A0B2E]/45 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-72 bg-white border-l border-purple-100/80 shadow-xl shadow-purple-950/5 lg:shadow-none flex flex-col transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="relative flex items-center justify-between px-6 py-5 border-b border-purple-100/80 bg-gradient-to-b from-[#FAF6FF] to-white overflow-hidden">
          <div className="pointer-events-none absolute -top-10 -left-10 h-28 w-28 rounded-full bg-[#E056FD]/10 blur-2xl" />
          <Link href="/dashboard" className="relative flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-white border border-purple-100 shadow-sm flex items-center justify-center p-1">
              <img
                src="/logo.png"
                alt="Lupus Care"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight bg-gradient-to-l from-[#5405BA] to-[#9D2CE6] bg-clip-text text-transparent">
                LUPUS CARE
              </h1>
              <span className="text-[11px] font-bold text-[#7E22CE] bg-[#F4ECFF] px-2.5 py-0.5 rounded-full inline-block mt-0.5">
                لوحة الإدارة
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-xl p-1.5 text-gray-500 hover:bg-purple-50"
            aria-label="إغلاق القائمة"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav Links */}
        <div className="px-4 pt-5 pb-2">
          <p className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
            القائمة الرئيسية
          </p>
        </div>
        <nav className="flex-1 px-4 pb-5 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-l from-[#5405BA] via-[#8E24E5] to-[#C840E9] text-white shadow-lg shadow-purple-600/25'
                    : 'text-gray-600 hover:bg-[#F4ECFF]/80 hover:text-[#5405BA]'
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-purple-50/70 text-[#7E22CE] group-hover:bg-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Admin User & Logout */}
        <div className="p-4 border-t border-purple-100/80 bg-[#FAF8FF]/60 space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-white p-3 border border-purple-100/80 shadow-xs">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#5405BA] to-[#9D2CE6] text-white flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm">
              {adminInitial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-[#181124] truncate">
                {adminName}
              </p>
              <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
            </div>
            <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-rose-200/80 bg-white px-4 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-all"
          >
            <LogOut className="h-4 w-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (Mobile + Desktop sleek glass header) */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-purple-100/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl p-2 text-gray-700 hover:bg-purple-50 hover:text-[#5405BA]"
              aria-label="فتح القائمة"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline-flex h-2.5 w-2.5 rounded-full bg-gradient-to-r from-[#5405BA] to-[#E056FD]" />
              <span className="text-sm font-extrabold text-[#181124]">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              لوحة التحكم نشطة
            </span>
            <div className="flex items-center gap-2 rounded-full bg-[#F4ECFF] px-3 py-1 text-xs font-bold text-[#5405BA]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>ADMIN</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
