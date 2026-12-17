'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FlaskConical,
  CalendarClock,
  ShoppingBag,
  PackageOpen,
  ArrowLeft,
  RefreshCw,
  Plus,
} from 'lucide-react';
import api, { extractApiError } from '@/lib/api';
import {
  extractList,
  extractPaginated,
  formatDate,
  formatEgp,
  getBookingStatusMeta,
  getId,
  getOrderStatusMeta,
} from '@/lib/helpers';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import type { CareOrder, CareProduct, Lab, LabBooking } from '@/types';

export default function DashboardHomePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalLabs: 0,
    pendingBookings: 0,
    totalProducts: 0,
    pendingOrders: 0,
  });
  const [latestBookings, setLatestBookings] = useState<LabBooking[]>([]);
  const [latestOrders, setLatestOrders] = useState<CareOrder[]>([]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [labsRes, bookingsRes, productsRes, ordersRes] = await Promise.allSettled([
        api.get('/labs'),
        api.get('/labs/admin/bookings', { params: { page: 1, limit: 20 } }),
        api.get('/care-store/products'),
        api.get('/care-store/admin/orders', { params: { page: 1, limit: 20 } }),
      ]);

      const labs =
        labsRes.status === 'fulfilled' ? extractList<Lab>(labsRes.value.data) : [];
      const products =
        productsRes.status === 'fulfilled'
          ? extractList<CareProduct>(productsRes.value.data)
          : [];

      const bookingsData =
        bookingsRes.status === 'fulfilled'
          ? extractPaginated<LabBooking>(bookingsRes.value.data, 1, 20)
          : { items: [], total: 0, page: 1, limit: 20, totalPages: 1 };

      const ordersData =
        ordersRes.status === 'fulfilled'
          ? extractPaginated<CareOrder>(ordersRes.value.data, 1, 20)
          : { items: [], total: 0, page: 1, limit: 20, totalPages: 1 };

      const pendingBookingsCount = bookingsData.items.filter(
        (b) => b.status === 'pending'
      ).length;
      const pendingOrdersCount = ordersData.items.filter(
        (o) => o.status === 'pending'
      ).length;

      setStats({
        totalLabs: labs.length,
        pendingBookings: pendingBookingsCount,
        totalProducts: products.length,
        pendingOrders: pendingOrdersCount,
      });

      setLatestBookings(bookingsData.items.slice(0, 5));
      setLatestOrders(ordersData.items.slice(0, 5));
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل بيانات لوحة التحكم'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const statCards = [
    {
      title: 'إجمالي المعامل',
      value: stats.totalLabs,
      icon: FlaskConical,
      gradient: 'from-[#5405BA] to-[#8E24E5]',
      softBg: 'bg-[#F4ECFF] text-[#5405BA]',
      href: '/dashboard/labs',
    },
    {
      title: 'حجوزات المعامل المعلقة',
      value: stats.pendingBookings,
      icon: CalendarClock,
      gradient: 'from-amber-500 to-orange-500',
      softBg: 'bg-amber-50 text-amber-600',
      href: '/dashboard/lab-bookings',
    },
    {
      title: 'إجمالي منتجات العناية',
      value: stats.totalProducts,
      icon: ShoppingBag,
      gradient: 'from-emerald-500 to-teal-500',
      softBg: 'bg-emerald-50 text-emerald-600',
      href: '/dashboard/care-store',
    },
    {
      title: 'طلبات المتجر المعلقة',
      value: stats.pendingOrders,
      icon: PackageOpen,
      gradient: 'from-fuchsia-600 to-pink-500',
      softBg: 'bg-fuchsia-50 text-fuchsia-600',
      href: '/dashboard/care-orders',
    },
  ];

  const adminName = user?.name || user?.fullName || 'مدير النظام';

  return (
    <div className="space-y-7">
      {/* Hero Welcome Banner */}
      <div className="relative rounded-3xl bg-gradient-to-l from-[#5405BA] via-[#7E22CE] to-[#C840E9] p-6 sm:p-8 text-white shadow-xl shadow-purple-900/15 overflow-hidden">
        <div className="pointer-events-none absolute -top-16 -left-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-24 h-48 w-48 rounded-full bg-[#E056FD]/25 blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold border border-white/20">
              مرحباً، {adminName}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-3">
              لوحة تحكم Lupus Care
            </h1>
            <p className="text-sm text-purple-100 mt-1.5 max-w-xl">
              تابع مؤشرات المعامل، حجوزات المرضى، ومنتجات وطلبات متجر العناية في الوقت الفعلي.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard/labs"
              className="inline-flex items-center gap-2 rounded-2xl bg-white text-[#5405BA] px-4 py-2.5 text-xs font-extrabold shadow-md hover:bg-purple-50 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>إدارة المعامل</span>
            </Link>
            <button
              type="button"
              onClick={loadDashboardData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث البيانات</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group relative rounded-3xl bg-white border border-purple-100/80 p-6 shadow-sm shadow-purple-950/5 hover:shadow-lg hover:shadow-purple-950/10 hover:-translate-y-0.5 transition-all duration-200 overflow-hidden"
            >
              <div
                className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-l ${card.gradient} opacity-80`}
              />
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-gray-500">{card.title}</p>
                  <p className="text-3xl font-extrabold text-[#181124] mt-2.5">
                    {loading ? '—' : card.value}
                  </p>
                </div>
                <div
                  className={`h-12 w-12 rounded-2xl flex items-center justify-center ${card.softBg} group-hover:scale-110 transition-transform duration-200`}
                >
                  <Icon className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-purple-50 flex items-center justify-between text-xs font-bold text-[#5405BA]">
                <span>عرض التفاصيل</span>
                <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Latest Lab Bookings */}
        <div className="rounded-3xl bg-white border border-purple-100/80 shadow-sm shadow-purple-950/5 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-purple-100/80 bg-gradient-to-l from-[#FAF7FF] to-white">
            <div>
              <h2 className="text-base font-extrabold text-[#181124]">آخر حجوزات المعامل</h2>
              <p className="text-[11px] text-gray-400">أحدث 5 حجوزات مسجلة</p>
            </div>
            <Link
              href="/dashboard/lab-bookings"
              className="inline-flex items-center gap-1 rounded-xl bg-[#F4ECFF] px-3 py-1.5 text-xs font-bold text-[#5405BA] hover:bg-[#5405BA] hover:text-white transition-colors"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#FAF8FF] text-xs font-bold text-gray-500 border-b border-purple-100/70">
                <tr>
                  <th className="px-5 py-3.5">المريض</th>
                  <th className="px-5 py-3.5">المعمل</th>
                  <th className="px-5 py-3.5">التاريخ</th>
                  <th className="px-5 py-3.5">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-gray-400">
                      جاري التحميل...
                    </td>
                  </tr>
                ) : latestBookings.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-gray-400">
                      لا توجد حجوزات حتى الآن
                    </td>
                  </tr>
                ) : (
                  latestBookings.map((booking) => {
                    const statusMeta = getBookingStatusMeta(booking.status);
                    const name =
                      booking.patient?.name ||
                      booking.patientName ||
                      booking.user?.name ||
                      booking.user?.fullName ||
                      'مريض';
                    return (
                      <tr key={getId(booking)} className="hover:bg-[#FAF7FF] transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="h-8 w-8 rounded-xl bg-[#F4ECFF] text-[#5405BA] font-bold text-xs flex items-center justify-center shrink-0">
                              {name.charAt(0)}
                            </span>
                            <span className="font-bold text-[#181124]">{name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-gray-600 font-medium">
                          {booking.lab?.nameAr || booking.labNameAr || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-gray-500 text-xs">
                          {formatDate(
                            booking.bookingDate ||
                              booking.scheduledDate ||
                              booking.appointmentDate ||
                              booking.createdAt
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusMeta.badgeClass}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {statusMeta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Latest Care Store Orders */}
        <div className="rounded-3xl bg-white border border-purple-100/80 shadow-sm shadow-purple-950/5 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-purple-100/80 bg-gradient-to-l from-[#FAF7FF] to-white">
            <div>
              <h2 className="text-base font-extrabold text-[#181124]">آخر طلبات متجر العناية</h2>
              <p className="text-[11px] text-gray-400">أحدث 5 طلبات شراء</p>
            </div>
            <Link
              href="/dashboard/care-orders"
              className="inline-flex items-center gap-1 rounded-xl bg-[#F4ECFF] px-3 py-1.5 text-xs font-bold text-[#5405BA] hover:bg-[#5405BA] hover:text-white transition-colors"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#FAF8FF] text-xs font-bold text-gray-500 border-b border-purple-100/70">
                <tr>
                  <th className="px-5 py-3.5">العميل</th>
                  <th className="px-5 py-3.5">الإجمالي</th>
                  <th className="px-5 py-3.5">التاريخ</th>
                  <th className="px-5 py-3.5">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-gray-400">
                      جاري التحميل...
                    </td>
                  </tr>
                ) : latestOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-gray-400">
                      لا توجد طلبات حتى الآن
                    </td>
                  </tr>
                ) : (
                  latestOrders.map((order) => {
                    const statusMeta = getOrderStatusMeta(order.status);
                    const name =
                      order.patient?.name ||
                      order.customerName ||
                      order.user?.name ||
                      order.user?.fullName ||
                      'عميل';
                    return (
                      <tr key={getId(order)} className="hover:bg-[#FAF7FF] transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="h-8 w-8 rounded-xl bg-[#F4ECFF] text-[#5405BA] font-bold text-xs flex items-center justify-center shrink-0">
                              {name.charAt(0)}
                            </span>
                            <span className="font-bold text-[#181124]">{name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-extrabold text-[#5405BA]">
                          {formatEgp(order.totalEgp)}
                        </td>
                        <td className="px-5 py-3.5 text-gray-500 text-xs">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusMeta.badgeClass}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {statusMeta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
