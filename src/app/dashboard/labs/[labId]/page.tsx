'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Papa from 'papaparse';
import {
  ArrowRight,
  Plus,
  Search,
  Pencil,
  Trash2,
  Upload,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import api, { extractApiError } from '@/lib/api';
import { extractList, formatEgp, getId } from '@/lib/helpers';
import { useToast } from '@/contexts/ToastContext';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import type { Lab, LabTest } from '@/types';

const INITIAL_TEST_FORM: Omit<LabTest, 'id' | '_id' | 'labId'> = {
  nameAr: '',
  nameEn: '',
  code: '',
  category: '',
  originalPriceEgp: 0,
  resultEtaAr: '',
  resultEtaEn: '',
};

export default function LabTestsPage() {
  const { labId } = useParams<{ labId: string }>();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [lab, setLab] = useState<Lab | null>(null);
  const [tests, setTests] = useState<LabTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<LabTest | null>(null);
  const [form, setForm] = useState<Omit<LabTest, 'id' | '_id' | 'labId'>>(INITIAL_TEST_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LabTest | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Bulk import state
  const [bulkPreviewOpen, setBulkPreviewOpen] = useState(false);
  const [bulkRows, setBulkRows] = useState<Array<Omit<LabTest, 'id' | '_id' | 'labId'>>>([]);
  const [bulkImporting, setBulkImporting] = useState(false);

  const fetchLabDetails = async () => {
    if (!labId) return;
    setLoading(true);
    try {
      const res = await api.get(`/labs/${labId}`);
      const payload = res.data?.data ?? res.data;
      const labData = (payload && typeof payload === 'object' && 'lab' in payload
        ? payload.lab
        : payload) as Lab | undefined;
      if (labData && typeof labData === 'object') {
        setLab(labData);
        const extractedTests = Array.isArray(labData.tests)
          ? (labData.tests as LabTest[])
          : extractList<LabTest>(payload);
        setTests(extractedTests);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل بيانات المعمل والتحاليل'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labId]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    tests.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [tests]);

  const filteredTests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tests.filter((t) => {
      const matchesCat = categoryFilter === 'all' || t.category === categoryFilter;
      const matchesQuery =
        !q ||
        t.nameAr?.toLowerCase().includes(q) ||
        t.nameEn?.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [tests, search, categoryFilter]);

  const openCreateModal = () => {
    setEditingTest(null);
    setForm(INITIAL_TEST_FORM);
    setModalOpen(true);
  };

  const openEditModal = (test: LabTest) => {
    setEditingTest(test);
    setForm({
      nameAr: test.nameAr || '',
      nameEn: test.nameEn || '',
      code: test.code || '',
      category: test.category || '',
      originalPriceEgp: Number(test.originalPriceEgp ?? 0),
      resultEtaAr: test.resultEtaAr || '',
      resultEtaEn: test.resultEtaEn || '',
    });
    setModalOpen(true);
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        originalPriceEgp: Number(form.originalPriceEgp) || 0,
      };
      if (editingTest) {
        await api.patch(`/labs/admin/${labId}/tests/${getId(editingTest)}`, payload);
        toast.success('تم تعديل التحليل بنجاح');
      } else {
        await api.post(`/labs/admin/${labId}/tests`, payload);
        toast.success('تم إضافة التحليل بنجاح');
      }
      setModalOpen(false);
      await fetchLabDetails();
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر حفظ التحليل'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTest = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/labs/admin/${labId}/tests/${getId(deleteTarget)}`);
      toast.success('تم حذف التحليل بنجاح');
      setDeleteTarget(null);
      await fetchLabDetails();
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر حذف التحليل'));
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = [
      'nameAr',
      'nameEn',
      'code',
      'category',
      'originalPriceEgp',
      'resultEtaAr',
      'resultEtaEn',
    ];
    const sampleRows = [
      ['صورة دم كاملة', 'Complete Blood Count (CBC)', 'CBC-01', 'Hematology', '250', 'خلال 24 ساعة', 'Within 24 hours'],
      ['تحليل الأجسام المضادة للنواة', 'ANA Screen', 'ANA-02', 'Immunology', '650', 'خلال 48 ساعة', 'Within 48 hours'],
    ];
    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...sampleRows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lupus-lab-tests-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed = results.data
          .map((row) => ({
            nameAr: (row.nameAr || '').trim(),
            nameEn: (row.nameEn || '').trim(),
            code: (row.code || '').trim(),
            category: (row.category || '').trim(),
            originalPriceEgp: Number(row.originalPriceEgp) || 0,
            resultEtaAr: (row.resultEtaAr || '').trim(),
            resultEtaEn: (row.resultEtaEn || '').trim(),
          }))
          .filter((r) => r.nameAr || r.nameEn || r.code);

        if (parsed.length === 0) {
          toast.error('الملف فارغ أو لا يحتوي على أعمدة صحيحة');
          return;
        }

        setBulkRows(parsed);
        setBulkPreviewOpen(true);
      },
      error: () => {
        toast.error('تعذر قراءة ملف CSV، تأكد من صيغة الملف');
      },
    });

    // Reset input so same file can be selected again
    e.target.value = '';
  };

  const handleBulkImport = async () => {
    if (bulkRows.length === 0) return;
    if (bulkRows.length > 200) {
      toast.warning('الحد الأقصى للاستيراد في المرة الواحدة هو 200 تحليل');
      return;
    }
    setBulkImporting(true);
    try {
      const res = await api.post(`/labs/admin/${labId}/tests/bulk`, { tests: bulkRows });
      const insertedCount =
        res.data?.data?.insertedCount ??
        res.data?.data?.tests?.length ??
        bulkRows.length;
      toast.success(`تم استيراد ${insertedCount} تحليل بنجاح`);
      setBulkPreviewOpen(false);
      setBulkRows([]);
      await fetchLabDetails();
    } catch (err) {
      toast.error(extractApiError(err, 'فشل استيراد التحاليل'));
    } finally {
      setBulkImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/labs"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5405BA] hover:underline mb-2"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>العودة إلى قائمة المعامل</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-[#1A1523]">
            تحاليل {lab?.nameAr || 'المعمل'}
          </h1>
          {lab && (
            <p className="text-sm text-gray-500 mt-0.5">
              {lab.cityAr} — {lab.addressAr}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-2 rounded-xl border border-[#EAE6F3] bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-purple-50 hover:text-[#5405BA] transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>تحميل قالب CSV جاهز</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-[#F3EBFF] px-4 py-2.5 text-sm font-bold text-[#5405BA] hover:bg-purple-100 transition-colors"
          >
            <Upload className="h-4 w-4" />
            <span>استيراد CSV (Bulk)</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[#5405BA] via-[#8E24E5] to-[#C840E9] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة تحليل</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-3xl border border-purple-100/80 shadow-sm shadow-purple-950/5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم التحليل أو الكود..."
            className="w-full rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] pr-10 pl-4 py-2.5 text-sm outline-none focus:border-[#5405BA] focus:bg-white transition-all"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-[#5405BA] focus:bg-white min-w-[180px]"
        >
          <option value="all">كل الفئات</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Tests Table */}
      <div className="rounded-3xl bg-white border border-purple-100/80 shadow-sm shadow-purple-950/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#FAF8FF] text-xs font-bold text-gray-500 border-b border-purple-100/70">
              <tr>
                <th className="px-4 py-3.5">اسم التحليل</th>
                <th className="px-4 py-3.5">الكود</th>
                <th className="px-4 py-3.5">الفئة</th>
                <th className="px-4 py-3.5">السعر الأساسي</th>
                <th className="px-4 py-3.5">مدة النتيجة</th>
                <th className="px-4 py-3.5 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE6F3]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                    جاري تحميل التحاليل...
                  </td>
                </tr>
              ) : filteredTests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                    لا توجد تحاليل مضافة لهذا المعمل
                  </td>
                </tr>
              ) : (
                filteredTests.map((test) => (
                  <tr key={getId(test)} className="hover:bg-[#F8F7FC]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#1A1523]">{test.nameAr}</p>
                      <p className="text-xs text-gray-400" dir="ltr">
                        {test.nameEn}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-md">
                        {test.code}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">{test.category}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#5405BA]">
                        {formatEgp(test.discountedPriceEgp ?? test.originalPriceEgp)}
                      </p>
                      {typeof test.discountedPriceEgp === 'number' &&
                        test.discountedPriceEgp < test.originalPriceEgp && (
                          <p className="text-[11px] text-gray-400 line-through">
                            {formatEgp(test.originalPriceEgp)}
                          </p>
                        )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-600">
                      <p>{test.resultEtaAr}</p>
                      <p className="text-gray-400" dir="ltr">
                        {test.resultEtaEn}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(test)}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-purple-50 hover:text-[#5405BA]"
                          title="تعديل"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(test)}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-rose-50 hover:text-rose-600"
                          title="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Single Test Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTest ? 'تعديل التحليل' : 'إضافة تحليل جديد'}
      >
        <form onSubmit={handleSaveTest} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم التحليل (عربي) *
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
                اسم التحليل (إنجليزي) *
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
                كود التحليل (Code) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                الفئة (Category) *
              </label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="مثال: Immunology"
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                السعر الأساسي (ج.م) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.originalPriceEgp}
                onChange={(e) =>
                  setForm({ ...form, originalPriceEgp: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div />

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                موعد النتيجة (عربي) *
              </label>
              <input
                type="text"
                required
                placeholder="خلال 24 ساعة"
                value={form.resultEtaAr}
                onChange={(e) => setForm({ ...form, resultEtaAr: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                موعد النتيجة (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                placeholder="Within 24 hours"
                value={form.resultEtaEn}
                onChange={(e) => setForm({ ...form, resultEtaEn: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>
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
              {saving ? 'جاري الحفظ...' : editingTest ? 'حفظ التعديلات' : 'إضافة التحليل'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk CSV Preview Modal */}
      <Modal
        isOpen={bulkPreviewOpen}
        onClose={() => setBulkPreviewOpen(false)}
        title="معاينة استيراد التحاليل من ملف CSV"
        subtitle={`تم قراءة ${bulkRows.length} تحليل من الملف، راجع البيانات قبل الاستيراد`}
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-[#F3EBFF] px-4 py-3 text-xs font-semibold text-[#5405BA]">
            <FileSpreadsheet className="h-4 w-4 shrink-0" />
            <span>
              تأكد من صحة الأكواد والأسعار قبل الضغط على &quot;استيراد الكل&quot;.
            </span>
          </div>

          <div className="max-h-80 overflow-auto rounded-xl border border-[#EAE6F3]">
            <table className="w-full text-xs text-right">
              <thead className="bg-[#F8F7FC] font-bold text-gray-600 sticky top-0">
                <tr>
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">الاسم (عربي)</th>
                  <th className="px-3 py-2.5">الاسم (إنجليزي)</th>
                  <th className="px-3 py-2.5">الكود</th>
                  <th className="px-3 py-2.5">الفئة</th>
                  <th className="px-3 py-2.5">السعر</th>
                  <th className="px-3 py-2.5">النتيجة</th>
                  <th className="px-3 py-2.5">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE6F3]">
                {bulkRows.map((row, idx) => (
                  <tr key={`${row.code}-${idx}`} className="hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                    <td className="px-3 py-2 font-semibold">{row.nameAr}</td>
                    <td className="px-3 py-2 text-gray-600" dir="ltr">
                      {row.nameEn}
                    </td>
                    <td className="px-3 py-2 font-mono">{row.code}</td>
                    <td className="px-3 py-2">{row.category}</td>
                    <td className="px-3 py-2 font-bold text-[#5405BA]">
                      {formatEgp(row.originalPriceEgp)}
                    </td>
                    <td className="px-3 py-2">{row.resultEtaAr}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setBulkRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-500 hover:text-rose-700"
                        title="إزالة الصف"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setBulkPreviewOpen(false)}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={bulkImporting || bulkRows.length === 0}
              onClick={handleBulkImport}
              className="rounded-xl bg-[#5405BA] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#430495] disabled:opacity-60"
            >
              {bulkImporting ? 'جاري الاستيراد...' : `استيراد الكل (${bulkRows.length})`}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTest}
        title="تأكيد حذف التحليل"
        message={`هل أنت متأكد من حذف تحليل "${deleteTarget?.nameAr || ''}"؟`}
        isLoading={deleting}
      />
    </div>
  );
}
