'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, Home, Building2, RefreshCw } from 'lucide-react';
import api, { extractApiError } from '@/lib/api';
import {
  extractList,
  extractPaginated,
  formatDate,
  formatEgp,
  getBookingStatusMeta,
  getId,
  LAB_BOOKING_STATUS_OPTIONS,
} from '@/lib/helpers';
import { useToast } from '@/contexts/ToastContext';
import Pagination from '@/components/Pagination';
import type { Lab, LabBooking, LabBookingStatus } from '@/types';

export default function LabBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<LabBooking[]>([]);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [labFilter, setLabFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const fetchLabs = async () => {
    try {
      const res = await api.get('/labs');
      setLabs(extractList<Lab>(res.data));
    } catch {
      // ignore non-blocking lab filter list failure
    }
  };

  const fetchBookings = async (targetPage = page) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {
        page: targetPage,
        limit,
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (labFilter !== 'all') params.labId = labFilter;
      if (dateFilter) params.date = dateFilter;

      const res = await api.get('/labs/admin/bookings', { params });
      const paginated = extractPaginated<LabBooking>(res.data, targetPage, limit);
      setBookings(paginated.items);
      setPage(paginated.page);
      setTotalPages(paginated.totalPages);
      setTotal(paginated.total);
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل حجوزات المعامل'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabs();
  }, []);

  useEffect(() => {
    fetchBookings(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, labFilter, dateFilter]);

  const handleStatusChange = async (bookingId: string, nextStatus: LabBookingStatus) => {
    setUpdatingId(bookingId);
    try {
      await api.patch(`/labs/admin/bookings/${bookingId}/status`, {
        status: nextStatus,
      });
      setBookings((prev) =>
        prev.map((b) => (getId(b) === bookingId ? { ...b, status: nextStatus } : b))
      );
      toast.success('تم تحديث حالة الحجز بنجاح');
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحديث حالة الحجز'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1A1523]">حجوزات المعامل</h1>
          <p className="text-sm text-gray-500 mt-1">
            متابعة حجوزات المرضى وتحديث حالات سحب العينات والنتائج
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchBookings(page)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#EAE6F3] bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-purple-50 hover:text-[#5405BA] transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-3xl border border-purple-100/80 shadow-sm shadow-purple-950/5">
        <div>
          <label className="block text-[11px] font-bold text-gray-500 mb-1">الحالة</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] px-3.5 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-[#5405BA] focus:bg-white"
          >
            <option value="all">كل الحالات</option>
            {LAB_BOOKING_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-gray-500 mb-1">المعمل</label>
          <select
            value={labFilter}
            onChange={(e) => setLabFilter(e.target.value)}
            className="w-full rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] px-3.5 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-[#5405BA] focus:bg-white"
          >
            <option value="all">كل المعامل</option>
            {labs.map((lab) => (
              <option key={getId(lab)} value={getId(lab)}>
                {lab.nameAr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-gray-500 mb-1">التاريخ</label>
          <div className="relative">
            <Calendar className="h-4 w-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] pr-10 pl-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-white border border-purple-100/80 shadow-sm shadow-purple-950/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#FAF8FF] text-xs font-bold text-gray-500 border-b border-purple-100/70">
              <tr>
                <th className="px-4 py-3.5">المريض</th>
                <th className="px-4 py-3.5">المعمل</th>
                <th className="px-4 py-3.5">التحاليل</th>
                <th className="px-4 py-3.5">نوع الزيارة</th>
                <th className="px-4 py-3.5">الموعد</th>
                <th className="px-4 py-3.5">الإجمالي</th>
                <th className="px-4 py-3.5">تغيير الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE6F3]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    جاري تحميل الحجوزات...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    لا توجد حجوزات مطابقة للفلتر
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => {
                  const id = getId(booking);
                  const statusMeta = getBookingStatusMeta(booking.status);
                  const patientName =
                    booking.patient?.name ||
                    booking.patientName ||
                    booking.user?.name ||
                    booking.user?.fullName ||
                    'مريض';
                  const phone =
                    booking.patient?.phone || booking.phone || booking.user?.phone;
                  const isHomeSample =
                    booking.sampleMethod === 'homeSample' || Boolean(booking.isHomeSample);
                  const finalAmount =
                    booking.finalPriceEgp ?? booking.totalPriceEgp ?? booking.totalEgp;
                  const dateValue =
                    booking.bookingDate ||
                    booking.scheduledDate ||
                    booking.appointmentDate ||
                    booking.createdAt;
                  const timeValue = booking.timeSlot || booking.scheduledTime;

                  return (
                    <tr key={id} className="hover:bg-[#F8F7FC]/60">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#1A1523]">{patientName}</p>
                        {phone && (
                          <p className="text-xs text-gray-400" dir="ltr">
                            {phone}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-gray-700">
                        {booking.lab?.nameAr || booking.labNameAr || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        {booking.testNameAr || booking.testNameEn ? (
                          <span className="rounded-md bg-[#F3EBFF] px-2.5 py-1 text-xs font-semibold text-[#5405BA]">
                            {booking.testNameAr || booking.testNameEn}
                          </span>
                        ) : booking.tests && booking.tests.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {booking.tests.slice(0, 2).map((t, idx) => (
                              <span
                                key={getId(t) || idx}
                                className="rounded-md bg-[#F3EBFF] px-2 py-0.5 text-[11px] font-semibold text-[#5405BA]"
                              >
                                {t.nameAr || t.nameEn}
                              </span>
                            ))}
                            {booking.tests.length > 2 && (
                              <span className="text-[11px] text-gray-400 font-semibold">
                                +{booking.tests.length - 2} أخرى
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {isHomeSample ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-xs font-semibold text-[#5405BA]">
                              <Home className="h-3 w-3" />
                              سحب منزلي
                            </span>
                            {booking.address && (
                              <p className="text-[11px] text-gray-400 line-clamp-1 max-w-[180px]">
                                {booking.address}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 border border-gray-200 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                            <Building2 className="h-3 w-3" />
                            في المعمل
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600">
                        <p>{formatDate(dateValue)}</p>
                        {timeValue && <p className="text-gray-400">{timeValue}</p>}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#5405BA]">
                        {formatEgp(finalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={booking.status}
                          disabled={updatingId === id || booking.status === 'cancelled'}
                          onChange={(e) =>
                            handleStatusChange(id, e.target.value as LabBookingStatus)
                          }
                          title={
                            booking.status === 'cancelled'
                              ? 'لا يمكن تعديل حجز ملغي'
                              : 'تغيير حالة الحجز'
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold outline-none cursor-pointer transition-all disabled:opacity-60 disabled:cursor-not-allowed ${statusMeta.badgeClass}`}
                        >
                          {LAB_BOOKING_STATUS_OPTIONS.map((opt) => (
                            <option
                              key={opt.value}
                              value={opt.value}
                              disabled={opt.value === 'pending'}
                              className="bg-white text-gray-800"
                            >
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          onPageChange={(nextPage) => fetchBookings(nextPage)}
        />
      </div>
    </div>
  );
}
