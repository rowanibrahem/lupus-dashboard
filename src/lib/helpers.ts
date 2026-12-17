import type {
  CareOrderStatus,
  CareProductCategory,
  LabBookingStatus,
  PaginatedResponse,
} from '@/types';

export function getId(item: { id?: string; _id?: string } | null | undefined): string {
  if (!item) return '';
  return item.id || item._id || '';
}

export function extractList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== 'object') return [];

  const obj = payload as Record<string, unknown>;
  const candidates = [
    obj.data,
    obj.items,
    obj.labs,
    obj.tests,
    obj.bookings,
    obj.products,
    obj.bundles,
    obj.orders,
    obj.results,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate as T[];
    if (candidate && typeof candidate === 'object') {
      const nested = candidate as Record<string, unknown>;
      if (Array.isArray(nested.items)) return nested.items as T[];
      if (Array.isArray(nested.data)) return nested.data as T[];
    }
  }
  return [];
}

export function extractPaginated<T>(
  payload: unknown,
  fallbackPage = 1,
  fallbackLimit = 10
): PaginatedResponse<T> {
  if (Array.isArray(payload)) {
    return {
      items: payload as T[],
      total: payload.length,
      page: fallbackPage,
      limit: fallbackLimit,
      totalPages: Math.max(1, Math.ceil(payload.length / fallbackLimit)),
    };
  }

  const obj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const nestedData =
    obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : null;

  const source = nestedData || obj;
  const items = extractList<T>(source);
  const meta = (source.meta && typeof source.meta === 'object'
    ? source.meta
    : source.pagination && typeof source.pagination === 'object'
      ? source.pagination
      : source) as Record<string, unknown>;

  const total = Number(meta.total ?? meta.totalCount ?? items.length) || items.length;
  const page = Number(meta.page ?? meta.currentPage ?? fallbackPage) || fallbackPage;
  const limit = Number(meta.limit ?? meta.perPage ?? fallbackLimit) || fallbackLimit;
  const totalPages =
    Number(meta.totalPages ?? meta.pages) || Math.max(1, Math.ceil(total / limit));

  return { items, total, page, limit, totalPages };
}

export function formatEgp(amount?: number | null): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '0 ج.م';
  return `${num.toLocaleString('ar-EG')} ج.م`;
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const LAB_BOOKING_STATUS_OPTIONS: Array<{
  value: LabBookingStatus;
  label: string;
  badgeClass: string;
}> = [
  { value: 'pending', label: 'قيد الانتظار', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'confirmed', label: 'مؤكد', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  {
    value: 'sampleCollected',
    label: 'تم سحب العينة',
    badgeClass: 'bg-purple-50 text-[#5405BA] border-purple-200',
  },
  { value: 'completed', label: 'مكتمل', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'cancelled', label: 'ملغي', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export const CARE_ORDER_STATUS_OPTIONS: Array<{
  value: CareOrderStatus;
  label: string;
  badgeClass: string;
}> = [
  { value: 'pending', label: 'قيد الانتظار', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'confirmed', label: 'مؤكد', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'shipping', label: 'جاري الشحن', badgeClass: 'bg-purple-50 text-[#5405BA] border-purple-200' },
  { value: 'delivered', label: 'تم التوصيل', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'cancelled', label: 'ملغي', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
];

export const CARE_PRODUCT_CATEGORIES: Array<{
  value: CareProductCategory;
  label: string;
}> = [
  { value: 'sunblock', label: 'واقي شمس (Sunblock)' },
  { value: 'supplements', label: 'مكملات غذائية (Supplements)' },
  { value: 'skincare', label: 'العناية بالبشرة (Skincare)' },
  { value: 'protectionGear', label: 'أدوات حماية (Protection Gear)' },
];

export function getBookingStatusMeta(status: string) {
  return (
    LAB_BOOKING_STATUS_OPTIONS.find((s) => s.value === status) || {
      value: status as LabBookingStatus,
      label: status,
      badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
    }
  );
}

export function getOrderStatusMeta(status: string) {
  return (
    CARE_ORDER_STATUS_OPTIONS.find((s) => s.value === status) || {
      value: status as CareOrderStatus,
      label: status,
      badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
    }
  );
}

export function getCategoryLabel(category: string): string {
  return CARE_PRODUCT_CATEGORIES.find((c) => c.value === category)?.label || category;
}
