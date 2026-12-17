'use client';

import React, { useEffect, useState } from 'react';
import { Eye, MapPin, Phone, RefreshCw } from 'lucide-react';
import api, { extractApiError } from '@/lib/api';
import {
  CARE_ORDER_STATUS_OPTIONS,
  extractPaginated,
  formatDate,
  formatEgp,
  getId,
  getOrderStatusMeta,
} from '@/lib/helpers';
import { useToast } from '@/contexts/ToastContext';
import Pagination from '@/components/Pagination';
import Modal from '@/components/Modal';
import type { CareOrder, CareOrderStatus } from '@/types';

export default function CareOrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState<CareOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<CareOrder | null>(null);

  const fetchOrders = async (targetPage = page) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {
        page: targetPage,
        limit,
      };
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await api.get('/care-store/admin/orders', { params });
      const paginated = extractPaginated<CareOrder>(res.data, targetPage, limit);
      setOrders(paginated.items);
      setPage(paginated.page);
      setTotalPages(paginated.totalPages);
      setTotal(paginated.total);
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل طلبات متجر العناية'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleStatusChange = async (orderId: string, nextStatus: CareOrderStatus) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/care-store/admin/orders/${orderId}/status`, {
        status: nextStatus,
      });
      setOrders((prev) =>
        prev.map((o) => (getId(o) === orderId ? { ...o, status: nextStatus } : o))
      );
      if (selectedOrder && getId(selectedOrder) === orderId) {
        setSelectedOrder({ ...selectedOrder, status: nextStatus });
      }
      toast.success('تم تحديث حالة الطلب بنجاح');
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحديث حالة الطلب'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1A1523]">طلبات متجر العناية</h1>
          <p className="text-sm text-gray-500 mt-1">
            مراجعة تفاصيل طلبات المتجر وتحديث حالة التوصيل
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchOrders(page)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#EAE6F3] bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-purple-50 hover:text-[#5405BA] transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-3xl border border-purple-100/80 shadow-sm shadow-purple-950/5">
        <label className="text-xs font-bold text-gray-500">تصفية حسب الحالة:</label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] px-4 py-2 text-sm font-semibold text-gray-700 outline-none focus:border-[#5405BA] focus:bg-white min-w-[200px]"
        >
          <option value="all">كل الحالات</option>
          {CARE_ORDER_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      <div className="rounded-3xl bg-white border border-purple-100/80 shadow-sm shadow-purple-950/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#FAF8FF] text-xs font-bold text-gray-500 border-b border-purple-100/70">
              <tr>
                <th className="px-4 py-3.5">العميل</th>
                <th className="px-4 py-3.5">الهاتف والعنوان</th>
                <th className="px-4 py-3.5">عدد العناصر</th>
                <th className="px-4 py-3.5">الإجمالي</th>
                <th className="px-4 py-3.5">التاريخ</th>
                <th className="px-4 py-3.5">تغيير الحالة</th>
                <th className="px-4 py-3.5 text-center">التفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE6F3]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    جاري تحميل الطلبات...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    لا توجد طلبات مطابقة
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const id = getId(order);
                  const statusMeta = getOrderStatusMeta(order.status);
                  const customerName =
                    order.patient?.name ||
                    order.customerName ||
                    order.user?.name ||
                    order.user?.fullName ||
                    'عميل';
                  const phone =
                    order.phone || order.patient?.phone || order.user?.phone || '—';
                  const address =
                    order.deliveryAddress || order.shippingAddress || order.address || '—';

                  return (
                    <tr key={id} className="hover:bg-[#F8F7FC]/60">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#1A1523]">{customerName}</p>
                        {order.orderNumber && (
                          <p className="text-[11px] font-mono text-gray-400">
                            #{order.orderNumber}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-gray-700" dir="ltr">
                          {phone}
                        </p>
                        <p className="text-xs text-gray-400 line-clamp-1 max-w-xs">
                          {address}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-gray-700">
                        {order.items?.length || 0} منتج
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#5405BA]">
                        {formatEgp(order.totalEgp)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={order.status}
                          disabled={updatingId === id || order.status === 'cancelled'}
                          onChange={(e) =>
                            handleStatusChange(id, e.target.value as CareOrderStatus)
                          }
                          title={
                            order.status === 'cancelled'
                              ? 'لا يمكن تعديل طلب ملغي'
                              : 'تغيير حالة الطلب'
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold outline-none cursor-pointer transition-all disabled:opacity-60 disabled:cursor-not-allowed ${statusMeta.badgeClass}`}
                        >
                          {CARE_ORDER_STATUS_OPTIONS.map((opt) => (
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
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F3EBFF] px-3 py-1.5 text-xs font-bold text-[#5405BA] hover:bg-[#5405BA] hover:text-white transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>عرض</span>
                        </button>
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
          onPageChange={(nextPage) => fetchOrders(nextPage)}
        />
      </div>

      {/* Order Details Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`تفاصيل الطلب ${selectedOrder?.orderNumber ? `#${selectedOrder.orderNumber}` : ''}`}
        subtitle={
          selectedOrder ? `تاريخ الطلب: ${formatDate(selectedOrder.createdAt)}` : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-5">
            {/* Customer & Shipping Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#F8F7FC] p-4 border border-[#EAE6F3]">
              <div className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-[#5405BA] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-gray-500">العميل والهاتف</p>
                  <p className="text-sm font-bold text-[#1A1523]">
                    {selectedOrder.patient?.name ||
                      selectedOrder.customerName ||
                      selectedOrder.user?.name ||
                      selectedOrder.user?.fullName ||
                      'عميل'}
                  </p>
                  <p className="text-xs text-gray-600" dir="ltr">
                    {selectedOrder.phone ||
                      selectedOrder.patient?.phone ||
                      selectedOrder.user?.phone ||
                      '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#5405BA] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-gray-500">عنوان التوصيل</p>
                  <p className="text-sm text-[#1A1523]">
                    {selectedOrder.deliveryAddress ||
                      selectedOrder.shippingAddress ||
                      selectedOrder.address ||
                      '—'}
                  </p>
                  {selectedOrder.notes && (
                    <p className="text-xs text-gray-500 mt-1">
                      ملاحظات: {selectedOrder.notes}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="rounded-xl border border-[#EAE6F3] overflow-hidden">
              <table className="w-full text-sm text-right">
                <thead className="bg-[#F8F7FC] text-xs font-bold text-gray-500">
                  <tr>
                    <th className="px-4 py-2.5">المنتج</th>
                    <th className="px-4 py-2.5 text-center">الكمية</th>
                    <th className="px-4 py-2.5 text-left">السعر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE6F3]">
                  {(selectedOrder.items || []).map((item, idx) => {
                    const name =
                      item.productNameAr ||
                      item.nameAr ||
                      item.product?.nameAr ||
                      item.productNameEn ||
                      item.nameEn ||
                      item.product?.nameEn ||
                      'منتج';
                    const unitPrice =
                      item.unitDiscountedPriceEgp ??
                      item.unitPriceEgp ??
                      item.priceEgp ??
                      0;
                    const lineTotal =
                      item.lineTotalEgp ?? item.totalEgp ?? unitPrice * item.quantity;
                    return (
                      <tr key={getId(item) || idx}>
                        <td className="px-4 py-2.5 font-semibold text-[#1A1523]">
                          {name}
                        </td>
                        <td className="px-4 py-2.5 text-center font-bold">
                          ×{item.quantity}
                        </td>
                        <td className="px-4 py-2.5 text-left font-bold text-[#5405BA]">
                          {formatEgp(lineTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="rounded-xl bg-[#F3EBFF]/50 border border-purple-200 p-4 space-y-2 text-sm">
              {typeof selectedOrder.subtotalEgp === 'number' && (
                <div className="flex items-center justify-between text-gray-600">
                  <span>المجموع الفرعي</span>
                  <span>{formatEgp(selectedOrder.subtotalEgp)}</span>
                </div>
              )}
              {(selectedOrder.savingsEgp ?? selectedOrder.discountEgp ?? 0) > 0 && (
                <div className="flex items-center justify-between text-emerald-700 font-semibold">
                  <span>إجمالي التوفير والخصومات</span>
                  <span>
                    - {formatEgp(selectedOrder.savingsEgp ?? selectedOrder.discountEgp)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-base font-extrabold text-[#1A1523] pt-2 border-t border-purple-200">
                <span>الإجمالي النهائي</span>
                <span className="text-[#5405BA]">{formatEgp(selectedOrder.totalEgp)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
