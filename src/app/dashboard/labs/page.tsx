'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  FlaskConical,
  MapPin,
  Phone,
  Home,
  BadgePercent,
} from 'lucide-react';
import api, { extractApiError } from '@/lib/api';
import { extractList, formatEgp, getId } from '@/lib/helpers';
import { useToast } from '@/contexts/ToastContext';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import type { Lab } from '@/types';

const INITIAL_LAB_FORM: Omit<Lab, 'id' | '_id'> = {
  nameAr: '',
  nameEn: '',
  cityAr: '',
  cityEn: '',
  addressAr: '',
  addressEn: '',
  workingHoursAr: '',
  workingHoursEn: '',
  phone: '',
  isOpenNow: true,
  hasHomeSample: false,
  homeSampleFeeEgp: 0,
  isPartner: false,
  discountPercent: 0,
  promoCode: '',
};

export default function LabsPage() {
  const toast = useToast();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLab, setEditingLab] = useState<Lab | null>(null);
  const [form, setForm] = useState<Omit<Lab, 'id' | '_id'>>(INITIAL_LAB_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Lab | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLabs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/labs');
      setLabs(extractList<Lab>(res.data));
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل قائمة المعامل'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cities = useMemo(() => {
    const set = new Set<string>();
    labs.forEach((lab) => {
      if (lab.cityAr) set.add(lab.cityAr);
    });
    return Array.from(set);
  }, [labs]);

  const filteredLabs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return labs.filter((lab) => {
      const matchesCity = cityFilter === 'all' || lab.cityAr === cityFilter;
      const matchesQuery =
        !q ||
        lab.nameAr?.toLowerCase().includes(q) ||
        lab.nameEn?.toLowerCase().includes(q) ||
        lab.phone?.toLowerCase().includes(q) ||
        lab.cityAr?.toLowerCase().includes(q);
      return matchesCity && matchesQuery;
    });
  }, [labs, search, cityFilter]);

  const openCreateModal = () => {
    setEditingLab(null);
    setForm(INITIAL_LAB_FORM);
    setModalOpen(true);
  };

  const openEditModal = (lab: Lab) => {
    setEditingLab(lab);
    setForm({
      nameAr: lab.nameAr || '',
      nameEn: lab.nameEn || '',
      cityAr: lab.cityAr || '',
      cityEn: lab.cityEn || '',
      addressAr: lab.addressAr || '',
      addressEn: lab.addressEn || '',
      workingHoursAr: lab.workingHoursAr || '',
      workingHoursEn: lab.workingHoursEn || '',
      phone: lab.phone || '',
      isOpenNow: Boolean(lab.isOpenNow),
      hasHomeSample: Boolean(lab.hasHomeSample),
      homeSampleFeeEgp: Number(lab.homeSampleFeeEgp ?? 0),
      isPartner: Boolean(lab.isPartner),
      discountPercent: Number(lab.discountPercent ?? 0),
      promoCode: lab.promoCode || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        homeSampleFeeEgp: Number(form.homeSampleFeeEgp) || 0,
        discountPercent: Number(form.discountPercent) || 0,
        promoCode: form.promoCode?.trim() || undefined,
      };

      if (editingLab) {
        const id = getId(editingLab);
        await api.patch(`/labs/admin/${id}`, payload);
        toast.success('تم تحديث بيانات المعمل بنجاح');
      } else {
        await api.post('/labs/admin', payload);
        toast.success('تم إضافة المعمل بنجاح');
      }
      setModalOpen(false);
      await fetchLabs();
    } catch (err) {
      toast.error(extractApiError(err, 'حدث خطأ أثناء حفظ بيانات المعمل'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/labs/admin/${getId(deleteTarget)}`);
      toast.success('تم حذف المعمل بنجاح');
      setDeleteTarget(null);
      await fetchLabs();
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر حذف المعمل'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1A1523]">إدارة المعامل</h1>
          <p className="text-sm text-gray-500 mt-1">
            إضافة وتعديل المعامل المعتمدة وإدارة تحاليل كل معمل
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[#5405BA] via-[#8E24E5] to-[#C840E9] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة معمل جديد</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-3xl border border-purple-100/80 shadow-sm shadow-purple-950/5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المعمل أو رقم الهاتف..."
            className="w-full rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] pr-10 pl-4 py-2.5 text-sm outline-none focus:border-[#5405BA] focus:bg-white transition-all"
          />
        </div>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-[#5405BA] focus:bg-white min-w-[180px]"
        >
          <option value="all">كل المدن</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-white border border-purple-100/80 shadow-sm shadow-purple-950/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#FAF8FF] text-xs font-bold text-gray-500 border-b border-purple-100/70">
              <tr>
                <th className="px-4 py-3.5">المعمل</th>
                <th className="px-4 py-3.5">المدينة والعنوان</th>
                <th className="px-4 py-3.5">الهاتف</th>
                <th className="px-4 py-3.5">سحب منزلي</th>
                <th className="px-4 py-3.5">الشراكة والخصم</th>
                <th className="px-4 py-3.5">الحالة</th>
                <th className="px-4 py-3.5 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE6F3]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    جاري تحميل المعامل...
                  </td>
                </tr>
              ) : filteredLabs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    لا توجد معامل مطابقة للبحث
                  </td>
                </tr>
              ) : (
                filteredLabs.map((lab) => {
                  const labId = getId(lab);
                  return (
                    <tr key={labId} className="hover:bg-[#F8F7FC]/60 transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#1A1523]">{lab.nameAr}</p>
                        <p className="text-xs text-gray-400" dir="ltr">
                          {lab.nameEn}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1 text-gray-700 font-medium">
                          <MapPin className="h-3.5 w-3.5 text-[#5405BA] shrink-0" />
                          <span>{lab.cityAr}</span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                          {lab.addressAr}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-700" dir="ltr">
                          <Phone className="h-3.5 w-3.5 text-gray-400" />
                          {lab.phone}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {lab.hasHomeSample ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-xs font-semibold text-[#5405BA]">
                            <Home className="h-3 w-3" />
                            {formatEgp(lab.homeSampleFeeEgp)}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">غير متاح</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {lab.isPartner ? (
                          <div className="flex flex-col gap-1">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <BadgePercent className="h-3.5 w-3.5" />
                              خصم {lab.discountPercent}%
                            </span>
                            {lab.promoCode && (
                              <span className="text-[11px] font-mono bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded w-fit">
                                {lab.promoCode}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">غير شريك</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                            lab.isOpenNow
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-gray-100 text-gray-600 border-gray-200'
                          }`}
                        >
                          {lab.isOpenNow ? 'مفتوح الآن' : 'مغلق'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <Link
                            href={`/dashboard/labs/${labId}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F3EBFF] px-3 py-1.5 text-xs font-bold text-[#5405BA] hover:bg-[#5405BA] hover:text-white transition-colors"
                          >
                            <FlaskConical className="h-3.5 w-3.5" />
                            <span>إدارة التحاليل</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(lab)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-purple-50 hover:text-[#5405BA] transition-colors"
                            title="تعديل"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(lab)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            title="حذف"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLab ? 'تعديل بيانات المعمل' : 'إضافة معمل جديد'}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم المعمل (عربي) *
              </label>
              <input
                type="text"
                required
                value={form.nameAr}
                onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم المعمل (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                المدينة (عربي) *
              </label>
              <input
                type="text"
                required
                value={form.cityAr}
                onChange={(e) => setForm({ ...form, cityAr: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                المدينة (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={form.cityEn}
                onChange={(e) => setForm({ ...form, cityEn: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                العنوان (عربي) *
              </label>
              <input
                type="text"
                required
                value={form.addressAr}
                onChange={(e) => setForm({ ...form, addressAr: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                العنوان (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={form.addressEn}
                onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                مواعيد العمل (عربي) *
              </label>
              <input
                type="text"
                required
                placeholder="مثال: يومياً من 9 ص إلى 10 م"
                value={form.workingHoursAr}
                onChange={(e) => setForm({ ...form, workingHoursAr: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                مواعيد العمل (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                placeholder="Daily 9 AM - 10 PM"
                value={form.workingHoursEn}
                onChange={(e) => setForm({ ...form, workingHoursEn: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                رقم الهاتف *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                رسوم السحب المنزلي (ج.م)
              </label>
              <input
                type="number"
                min={0}
                value={form.homeSampleFeeEgp}
                onChange={(e) =>
                  setForm({ ...form, homeSampleFeeEgp: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                نسبة الخصم (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.discountPercent}
                onChange={(e) =>
                  setForm({ ...form, discountPercent: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                كود الخصم (Promo Code)
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.promoCode || ''}
                onChange={(e) => setForm({ ...form, promoCode: e.target.value })}
                placeholder="LUPUS20"
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isOpenNow}
                onChange={(e) => setForm({ ...form, isOpenNow: e.target.checked })}
                className="h-4 w-4 accent-[#5405BA] rounded"
              />
              <span>مفتوح الآن</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.hasHomeSample}
                onChange={(e) => setForm({ ...form, hasHomeSample: e.target.checked })}
                className="h-4 w-4 accent-[#5405BA] rounded"
              />
              <span>يتوفر سحب منزلي</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPartner}
                onChange={(e) => setForm({ ...form, isPartner: e.target.checked })}
                className="h-4 w-4 accent-[#5405BA] rounded"
              />
              <span>معمل شريك (Partner)</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EAE6F3]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#5405BA] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#430495] disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : editingLab ? 'حفظ التعديلات' : 'إضافة المعمل'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="تأكيد حذف المعمل"
        message={`هل أنت متأكد من حذف معمل "${deleteTarget?.nameAr || ''}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        isLoading={deleting}
      />
    </div>
  );
}
