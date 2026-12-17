'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Layers,
  Check,
} from 'lucide-react';
import api, { extractApiError } from '@/lib/api';
import {
  CARE_PRODUCT_CATEGORIES,
  extractList,
  formatEgp,
  getCategoryLabel,
  getId,
} from '@/lib/helpers';
import { useToast } from '@/contexts/ToastContext';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import type { CareBundle, CareProduct, CareProductCategory } from '@/types';

interface ProductFormState {
  nameAr: string;
  nameEn: string;
  brand: string;
  category: CareProductCategory;
  subtitleAr: string;
  subtitleEn: string;
  whySafeAr: string;
  whySafeEn: string;
  highlightsArText: string;
  highlightsEnText: string;
  originalPriceEgp: number;
  partnerDiscountPercent: number;
  promoCode: string;
  inStock: boolean;
  isActive: boolean;
}

const INITIAL_PRODUCT_FORM: ProductFormState = {
  nameAr: '',
  nameEn: '',
  brand: '',
  category: 'sunblock',
  subtitleAr: '',
  subtitleEn: '',
  whySafeAr: '',
  whySafeEn: '',
  highlightsArText: '',
  highlightsEnText: '',
  originalPriceEgp: 0,
  partnerDiscountPercent: 0,
  promoCode: '',
  inStock: true,
  isActive: true,
};

interface BundleFormState {
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  originalPriceEgp: number;
  bundlePriceEgp: number;
  productIds: string[];
  isActive: boolean;
}

const INITIAL_BUNDLE_FORM: BundleFormState = {
  titleAr: '',
  titleEn: '',
  descAr: '',
  descEn: '',
  originalPriceEgp: 0,
  bundlePriceEgp: 0,
  productIds: [],
  isActive: true,
};

export default function CareStorePage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'products' | 'bundles'>('products');

  // Products state
  const [products, setProducts] = useState<CareProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CareProduct | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(INITIAL_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deleteProductTarget, setDeleteProductTarget] = useState<CareProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  // Bundles state
  const [bundles, setBundles] = useState<CareBundle[]>([]);
  const [loadingBundles, setLoadingBundles] = useState(true);
  const [bundleModalOpen, setBundleModalOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<CareBundle | null>(null);
  const [bundleForm, setBundleForm] = useState<BundleFormState>(INITIAL_BUNDLE_FORM);
  const [savingBundle, setSavingBundle] = useState(false);
  const [deleteBundleTarget, setDeleteBundleTarget] = useState<CareBundle | null>(null);
  const [deletingBundle, setDeletingBundle] = useState(false);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await api.get('/care-store/products');
      setProducts(extractList<CareProduct>(res.data));
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل المنتجات'));
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchBundles = async () => {
    setLoadingBundles(true);
    try {
      const res = await api.get('/care-store/bundles');
      setBundles(extractList<CareBundle>(res.data));
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر تحميل الباقات'));
    } finally {
      setLoadingBundles(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchBundles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
      const matchesQuery =
        !q ||
        p.nameAr?.toLowerCase().includes(q) ||
        p.nameEn?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, search, categoryFilter]);

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProductForm(INITIAL_PRODUCT_FORM);
    setProductModalOpen(true);
  };

  const openEditProduct = (product: CareProduct) => {
    setEditingProduct(product);
    setProductForm({
      nameAr: product.nameAr || '',
      nameEn: product.nameEn || '',
      brand: product.brand || '',
      category: product.category || 'sunblock',
      subtitleAr: product.subtitleAr || '',
      subtitleEn: product.subtitleEn || '',
      whySafeAr: product.whySafeAr || '',
      whySafeEn: product.whySafeEn || '',
      highlightsArText: Array.isArray(product.highlightsAr)
        ? product.highlightsAr.join('\n')
        : '',
      highlightsEnText: Array.isArray(product.highlightsEn)
        ? product.highlightsEn.join('\n')
        : '',
      originalPriceEgp: Number(product.originalPriceEgp ?? 0),
      partnerDiscountPercent: Number(product.partnerDiscountPercent ?? 0),
      promoCode: product.promoCode || '',
      inStock: Boolean(product.inStock),
      isActive: Boolean(product.isActive),
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        nameAr: productForm.nameAr,
        nameEn: productForm.nameEn,
        brand: productForm.brand,
        category: productForm.category,
        subtitleAr: productForm.subtitleAr,
        subtitleEn: productForm.subtitleEn,
        whySafeAr: productForm.whySafeAr,
        whySafeEn: productForm.whySafeEn,
        highlightsAr: productForm.highlightsArText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        highlightsEn: productForm.highlightsEnText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        originalPriceEgp: Number(productForm.originalPriceEgp) || 0,
        partnerDiscountPercent: Number(productForm.partnerDiscountPercent) || 0,
        promoCode: productForm.promoCode.trim() || undefined,
        inStock: productForm.inStock,
        isActive: productForm.isActive,
      };

      if (editingProduct) {
        await api.patch(`/care-store/admin/products/${getId(editingProduct)}`, payload);
        toast.success('تم تحديث المنتج بنجاح');
      } else {
        await api.post('/care-store/admin/products', payload);
        toast.success('تم إضافة المنتج بنجاح');
      }
      setProductModalOpen(false);
      await fetchProducts();
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر حفظ المنتج'));
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickToggle = async (
    product: CareProduct,
    field: 'inStock' | 'isActive'
  ) => {
    const id = getId(product);
    const nextValue = !product[field];
    setProducts((prev) =>
      prev.map((p) => (getId(p) === id ? { ...p, [field]: nextValue } : p))
    );
    try {
      await api.patch(`/care-store/admin/products/${id}`, { [field]: nextValue });
      toast.success('تم تحديث حالة المنتج');
    } catch (err) {
      // Revert on failure
      setProducts((prev) =>
        prev.map((p) => (getId(p) === id ? { ...p, [field]: !nextValue } : p))
      );
      toast.error(extractApiError(err, 'تعذر تحديث حالة المنتج'));
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteProductTarget) return;
    setDeletingProduct(true);
    try {
      await api.delete(`/care-store/admin/products/${getId(deleteProductTarget)}`);
      toast.success('تم حذف المنتج بنجاح');
      setDeleteProductTarget(null);
      await fetchProducts();
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر حذف المنتج'));
    } finally {
      setDeletingProduct(false);
    }
  };

  // Bundle handlers
  const openCreateBundle = () => {
    setEditingBundle(null);
    setBundleForm(INITIAL_BUNDLE_FORM);
    setBundleModalOpen(true);
  };

  const openEditBundle = (bundle: CareBundle) => {
    setEditingBundle(bundle);
    const ids =
      bundle.productIds && bundle.productIds.length > 0
        ? bundle.productIds
        : (bundle.products || []).map((p) => getId(p)).filter(Boolean);

    setBundleForm({
      titleAr: bundle.titleAr || bundle.nameAr || '',
      titleEn: bundle.titleEn || bundle.nameEn || '',
      descAr: bundle.descAr || bundle.descriptionAr || '',
      descEn: bundle.descEn || bundle.descriptionEn || '',
      originalPriceEgp: Number(bundle.originalPriceEgp ?? 0),
      bundlePriceEgp: Number(bundle.bundlePriceEgp ?? 0),
      productIds: ids,
      isActive: bundle.isActive !== false,
    });
    setBundleModalOpen(true);
  };

  const toggleBundleProduct = (productId: string) => {
    setBundleForm((prev) => {
      const exists = prev.productIds.includes(productId);
      return {
        ...prev,
        productIds: exists
          ? prev.productIds.filter((id) => id !== productId)
          : [...prev.productIds, productId],
      };
    });
  };

  const handleSaveBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bundleForm.productIds.length === 0) {
      toast.warning('اختر منتجاً واحداً على الأقل داخل الباقة');
      return;
    }
    setSavingBundle(true);
    try {
      const payload = {
        titleAr: bundleForm.titleAr,
        titleEn: bundleForm.titleEn,
        descAr: bundleForm.descAr,
        descEn: bundleForm.descEn,
        originalPriceEgp: Number(bundleForm.originalPriceEgp) || 0,
        bundlePriceEgp: Number(bundleForm.bundlePriceEgp) || 0,
        productIds: bundleForm.productIds,
        isActive: bundleForm.isActive,
      };
      if (editingBundle) {
        await api.patch(`/care-store/admin/bundles/${getId(editingBundle)}`, payload);
        toast.success('تم تحديث الباقة بنجاح');
      } else {
        await api.post('/care-store/admin/bundles', payload);
        toast.success('تم إضافة الباقة بنجاح');
      }
      setBundleModalOpen(false);
      await fetchBundles();
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر حفظ الباقة'));
    } finally {
      setSavingBundle(false);
    }
  };

  const handleDeleteBundle = async () => {
    if (!deleteBundleTarget) return;
    setDeletingBundle(true);
    try {
      await api.delete(`/care-store/admin/bundles/${getId(deleteBundleTarget)}`);
      toast.success('تم حذف الباقة بنجاح');
      setDeleteBundleTarget(null);
      await fetchBundles();
    } catch (err) {
      toast.error(extractApiError(err, 'تعذر حذف الباقة'));
    } finally {
      setDeletingBundle(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1A1523]">إدارة متجر العناية</h1>
          <p className="text-sm text-gray-500 mt-1">
            إدارة المنتجات الآمنة لمرضى الذئبة الحمراء والباقات المجمعة
          </p>
        </div>

        {activeTab === 'products' ? (
          <button
            type="button"
            onClick={openCreateProduct}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[#5405BA] via-[#8E24E5] to-[#C840E9] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة منتج جديد</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={openCreateBundle}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[#5405BA] via-[#8E24E5] to-[#C840E9] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة باقة جديدة</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-purple-100/80 shadow-xs w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all ${
            activeTab === 'products'
              ? 'bg-gradient-to-l from-[#5405BA] to-[#8E24E5] text-white shadow-md shadow-purple-600/20'
              : 'text-gray-600 hover:bg-purple-50 hover:text-[#5405BA]'
          }`}
        >
          <Package className="h-4 w-4" />
          <span>المنتجات ({products.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bundles')}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all ${
            activeTab === 'bundles'
              ? 'bg-gradient-to-l from-[#5405BA] to-[#8E24E5] text-white shadow-md shadow-purple-600/20'
              : 'text-gray-600 hover:bg-purple-50 hover:text-[#5405BA]'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>الباقات ({bundles.length})</span>
        </button>
      </div>

      {activeTab === 'products' ? (
        <>
          {/* Product Filters */}
          <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-[#EAE6F3]">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم المنتج أو العلامة التجارية..."
                className="w-full rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] pr-10 pl-4 py-2.5 text-sm outline-none focus:border-[#5405BA] focus:bg-white transition-all"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#EAE6F3] bg-[#F8F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-[#5405BA] focus:bg-white min-w-[200px]"
            >
              <option value="all">كل الفئات</option>
              {CARE_PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Products Table */}
          <div className="rounded-2xl bg-white border border-[#EAE6F3] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-[#F8F7FC] text-xs font-bold text-gray-500 border-b border-[#EAE6F3]">
                  <tr>
                    <th className="px-4 py-3.5">المنتج</th>
                    <th className="px-4 py-3.5">العلامة التجارية</th>
                    <th className="px-4 py-3.5">الفئة</th>
                    <th className="px-4 py-3.5">السعر والخصم</th>
                    <th className="px-4 py-3.5 text-center">متوفر (In Stock)</th>
                    <th className="px-4 py-3.5 text-center">نشط (Active)</th>
                    <th className="px-4 py-3.5 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE6F3]">
                  {loadingProducts ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                        جاري تحميل المنتجات...
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                        لا توجد منتجات مطابقة
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => {
                      const id = getId(product);
                      return (
                        <tr key={id} className="hover:bg-[#F8F7FC]/60">
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#1A1523]">{product.nameAr}</p>
                            <p className="text-xs text-gray-400" dir="ltr">
                              {product.nameEn}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-gray-700">
                            {product.brand}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="rounded-full bg-[#F3EBFF] px-2.5 py-0.5 text-xs font-semibold text-[#5405BA]">
                              {getCategoryLabel(product.category)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#5405BA]">
                              {formatEgp(
                                product.discountedPriceEgp ?? product.originalPriceEgp
                              )}
                            </p>
                            {typeof product.discountedPriceEgp === 'number' &&
                              product.discountedPriceEgp < product.originalPriceEgp && (
                                <p className="text-[11px] text-gray-400 line-through">
                                  {formatEgp(product.originalPriceEgp)}
                                </p>
                              )}
                            {product.partnerDiscountPercent > 0 && (
                              <p className="text-[11px] text-emerald-600 font-semibold">
                                خصم شريك {product.partnerDiscountPercent}%
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(product, 'inStock')}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                product.inStock ? 'bg-emerald-500' : 'bg-gray-300'
                              }`}
                              aria-label="تبديل التوفر"
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  product.inStock ? '-translate-x-6' : '-translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(product, 'isActive')}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                product.isActive ? 'bg-[#5405BA]' : 'bg-gray-300'
                              }`}
                              aria-label="تبديل التفعيل"
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  product.isActive ? '-translate-x-6' : '-translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditProduct(product)}
                                className="rounded-lg p-1.5 text-gray-500 hover:bg-purple-50 hover:text-[#5405BA]"
                                title="تعديل"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteProductTarget(product)}
                                className="rounded-lg p-1.5 text-gray-500 hover:bg-rose-50 hover:text-rose-600"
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
        </>
      ) : (
        /* Bundles Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {loadingBundles ? (
            <div className="col-span-full py-12 text-center text-gray-400">
              جاري تحميل الباقات...
            </div>
          ) : bundles.length === 0 ? (
            <div className="col-span-full py-12 text-center text-gray-400 bg-white rounded-2xl border border-[#EAE6F3]">
              لا توجد باقات مضافة حتى الآن
            </div>
          ) : (
            bundles.map((bundle) => {
              const id = getId(bundle);
              const count =
                bundle.productIds?.length ?? bundle.products?.length ?? 0;
              return (
                <div
                  key={id}
                  className="rounded-2xl bg-white border border-[#EAE6F3] p-5 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[#1A1523]">
                          {bundle.titleAr || bundle.nameAr}
                        </h3>
                        <p className="text-xs text-gray-400" dir="ltr">
                          {bundle.titleEn || bundle.nameEn}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                          bundle.isActive !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-gray-100 text-gray-500 border-gray-200'
                        }`}
                      >
                        {bundle.isActive !== false ? 'نشط' : 'متوقف'}
                      </span>
                    </div>

                    {(bundle.descAr || bundle.descriptionAr) && (
                      <p className="text-xs text-gray-600 mt-3 line-clamp-2">
                        {bundle.descAr || bundle.descriptionAr}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#F3EBFF] px-2.5 py-1 text-xs font-bold text-[#5405BA]">
                        {count} منتجات
                      </span>
                      {typeof bundle.bundlePriceEgp === 'number' &&
                        bundle.bundlePriceEgp > 0 && (
                          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            {formatEgp(bundle.bundlePriceEgp)}
                          </span>
                        )}
                      {typeof bundle.savingsEgp === 'number' && bundle.savingsEgp > 0 && (
                        <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                          توفير {formatEgp(bundle.savingsEgp)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAE6F3]">
                    <button
                      type="button"
                      onClick={() => openEditBundle(bundle)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-[#5405BA] hover:bg-purple-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>تعديل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteBundleTarget(bundle)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Product Modal */}
      <Modal
        isOpen={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? 'تعديل المنتج' : 'إضافة منتج جديد'}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم المنتج (عربي) *
              </label>
              <input
                type="text"
                required
                value={productForm.nameAr}
                onChange={(e) => setProductForm({ ...productForm, nameAr: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم المنتج (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={productForm.nameEn}
                onChange={(e) => setProductForm({ ...productForm, nameEn: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                العلامة التجارية (Brand) *
              </label>
              <input
                type="text"
                required
                value={productForm.brand}
                onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                الفئة (Category) *
              </label>
              <select
                value={productForm.category}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    category: e.target.value as CareProductCategory,
                  })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              >
                {CARE_PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                العنوان الفرعي (عربي) *
              </label>
              <input
                type="text"
                required
                value={productForm.subtitleAr}
                onChange={(e) =>
                  setProductForm({ ...productForm, subtitleAr: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                العنوان الفرعي (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={productForm.subtitleEn}
                onChange={(e) =>
                  setProductForm({ ...productForm, subtitleEn: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                لماذا هو آمن لمرضى الذئبة؟ (عربي) *
              </label>
              <textarea
                rows={2}
                required
                value={productForm.whySafeAr}
                onChange={(e) =>
                  setProductForm({ ...productForm, whySafeAr: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                لماذا هو آمن؟ (إنجليزي) *
              </label>
              <textarea
                rows={2}
                dir="ltr"
                required
                value={productForm.whySafeEn}
                onChange={(e) =>
                  setProductForm({ ...productForm, whySafeEn: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                المميزات (عربي — كل ميزة في سطر)
              </label>
              <textarea
                rows={3}
                placeholder="خالي من العطور&#10;حماية SPF 50+"
                value={productForm.highlightsArText}
                onChange={(e) =>
                  setProductForm({ ...productForm, highlightsArText: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                المميزات (إنجليزي — كل ميزة في سطر)
              </label>
              <textarea
                rows={3}
                dir="ltr"
                placeholder="Fragrance-free&#10;SPF 50+ protection"
                value={productForm.highlightsEnText}
                onChange={(e) =>
                  setProductForm({ ...productForm, highlightsEnText: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2 text-sm text-left outline-none focus:border-[#5405BA]"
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
                value={productForm.originalPriceEgp}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    originalPriceEgp: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                نسبة خصم الشريك (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={productForm.partnerDiscountPercent}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    partnerDiscountPercent: Number(e.target.value),
                  })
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
                value={productForm.promoCode}
                onChange={(e) =>
                  setProductForm({ ...productForm, promoCode: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={productForm.inStock}
                onChange={(e) =>
                  setProductForm({ ...productForm, inStock: e.target.checked })
                }
                className="h-4 w-4 accent-[#5405BA] rounded"
              />
              <span>متوفر بالمخزون (In Stock)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={productForm.isActive}
                onChange={(e) =>
                  setProductForm({ ...productForm, isActive: e.target.checked })
                }
                className="h-4 w-4 accent-[#5405BA] rounded"
              />
              <span>نشط بالمتجر (Active)</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EAE6F3]">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={savingProduct}
              className="rounded-xl bg-[#5405BA] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#430495] disabled:opacity-60"
            >
              {savingProduct
                ? 'جاري الحفظ...'
                : editingProduct
                  ? 'حفظ التعديلات'
                  : 'إضافة المنتج'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bundle Modal */}
      <Modal
        isOpen={bundleModalOpen}
        onClose={() => setBundleModalOpen(false)}
        title={editingBundle ? 'تعديل الباقة' : 'إضافة باقة جديدة'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveBundle} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم الباقة (عربي) *
              </label>
              <input
                type="text"
                required
                value={bundleForm.titleAr}
                onChange={(e) => setBundleForm({ ...bundleForm, titleAr: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اسم الباقة (إنجليزي) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={bundleForm.titleEn}
                onChange={(e) => setBundleForm({ ...bundleForm, titleEn: e.target.value })}
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                الوصف (عربي) *
              </label>
              <textarea
                rows={2}
                required
                value={bundleForm.descAr}
                onChange={(e) =>
                  setBundleForm({ ...bundleForm, descAr: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                الوصف (إنجليزي) *
              </label>
              <textarea
                rows={2}
                dir="ltr"
                required
                value={bundleForm.descEn}
                onChange={(e) =>
                  setBundleForm({ ...bundleForm, descEn: e.target.value })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2 text-sm text-left outline-none focus:border-[#5405BA]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                السعر الأصلي قبل الباقة (ج.م) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={bundleForm.originalPriceEgp}
                onChange={(e) =>
                  setBundleForm({ ...bundleForm, originalPriceEgp: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                سعر الباقة النهائي (ج.م) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={bundleForm.bundlePriceEgp}
                onChange={(e) =>
                  setBundleForm({ ...bundleForm, bundlePriceEgp: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#EAE6F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#5405BA]"
              />
            </div>
          </div>

          {/* Multi-select products */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-2">
              اختر المنتجات داخل الباقة ({bundleForm.productIds.length} محدد) *
            </label>
            <div className="max-h-52 overflow-y-auto rounded-xl border border-[#EAE6F3] divide-y divide-[#EAE6F3]">
              {products.length === 0 ? (
                <p className="p-4 text-xs text-gray-400 text-center">
                  لا توجد منتجات متاحة للاختيار
                </p>
              ) : (
                products.map((product) => {
                  const pid = getId(product);
                  const selected = bundleForm.productIds.includes(pid);
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => toggleBundleProduct(pid)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-right text-sm transition-colors ${
                        selected ? 'bg-[#F3EBFF]/70' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-[#1A1523]">{product.nameAr}</p>
                        <p className="text-[11px] text-gray-400">
                          {product.brand} — {formatEgp(product.originalPriceEgp)}
                        </p>
                      </div>
                      <span
                        className={`h-5 w-5 rounded-md flex items-center justify-center border ${
                          selected
                            ? 'bg-[#5405BA] border-[#5405BA] text-white'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={bundleForm.isActive}
              onChange={(e) => setBundleForm({ ...bundleForm, isActive: e.target.checked })}
              className="h-4 w-4 accent-[#5405BA] rounded"
            />
            <span>الباقة نشطة</span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EAE6F3]">
            <button
              type="button"
              onClick={() => setBundleModalOpen(false)}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={savingBundle}
              className="rounded-xl bg-[#5405BA] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#430495] disabled:opacity-60"
            >
              {savingBundle
                ? 'جاري الحفظ...'
                : editingBundle
                  ? 'حفظ التعديلات'
                  : 'إضافة الباقة'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteProductTarget)}
        onClose={() => setDeleteProductTarget(null)}
        onConfirm={handleDeleteProduct}
        title="تأكيد حذف المنتج"
        message={`هل أنت متأكد من حذف منتج "${deleteProductTarget?.nameAr || ''}"؟`}
        isLoading={deletingProduct}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteBundleTarget)}
        onClose={() => setDeleteBundleTarget(null)}
        onConfirm={handleDeleteBundle}
        title="تأكيد حذف الباقة"
        message={`هل أنت متأكد من حذف باقة "${deleteBundleTarget?.titleAr || deleteBundleTarget?.nameAr || ''}"؟`}
        isLoading={deletingBundle}
      />
    </div>
  );
}
