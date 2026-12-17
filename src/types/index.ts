export type UserRole = 'ADMIN' | 'PATIENT' | 'DOCTOR' | string;

export interface User {
  id?: string;
  _id?: string;
  name?: string;
  fullName?: string;
  email: string;
  phone?: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
}

export interface Lab {
  id?: string;
  _id?: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  addressAr: string;
  addressEn: string;
  workingHoursAr: string;
  workingHoursEn: string;
  phone: string;
  isOpenNow: boolean;
  hasHomeSample: boolean;
  homeSampleFeeEgp: number;
  isPartner: boolean;
  discountPercent: number;
  promoCode?: string | null;
  averageRating?: number;
  reviewsCount?: number;
  testsCount?: number;
  tests?: LabTest[];
}

export interface LabTest {
  id?: string;
  _id?: string;
  labId?: string;
  nameAr: string;
  nameEn: string;
  code: string;
  category: string;
  originalPriceEgp: number;
  discountedPriceEgp?: number;
  resultEtaAr: string;
  resultEtaEn: string;
}

export type LabSampleMethod = 'branch' | 'homeSample';

export type LabBookingStatus =
  | 'pending'
  | 'confirmed'
  | 'sampleCollected'
  | 'completed'
  | 'cancelled';

export interface LabBooking {
  id?: string;
  _id?: string;
  bookingNumber?: string;
  patientId?: string;
  patientName?: string;
  patient?: {
    id?: string;
    name?: string;
    phone?: string;
    email?: string;
  };
  user?: {
    id?: string;
    _id?: string;
    name?: string;
    fullName?: string;
    email?: string;
    phone?: string;
  };
  lab?: {
    id?: string;
    _id?: string;
    nameAr?: string;
    nameEn?: string;
    cityAr?: string;
  };
  labId?: string;
  labNameAr?: string;
  testId?: string;
  testNameAr?: string;
  testNameEn?: string;
  tests?: Array<{
    id?: string;
    _id?: string;
    nameAr?: string;
    nameEn?: string;
    priceEgp?: number;
    originalPriceEgp?: number;
  }>;
  sampleMethod?: LabSampleMethod;
  bookingDate?: string;
  timeSlot?: string;
  status: LabBookingStatus;
  scheduledDate?: string;
  appointmentDate?: string;
  scheduledTime?: string;
  isHomeSample?: boolean;
  address?: string | null;
  phone?: string;
  originalPriceEgp?: number;
  appliedDiscountPercent?: number;
  homeSampleFeeEgp?: number;
  finalPriceEgp?: number;
  promoCode?: string | null;
  totalPriceEgp?: number;
  totalEgp?: number;
  createdAt: string;
}

export type CareProductCategory =
  | 'sunblock'
  | 'supplements'
  | 'skincare'
  | 'protectionGear';

export interface CareProduct {
  id?: string;
  _id?: string;
  nameAr: string;
  nameEn: string;
  brand: string;
  category: CareProductCategory;
  subtitleAr: string;
  subtitleEn: string;
  whySafeAr: string;
  whySafeEn: string;
  highlightsAr: string[];
  highlightsEn: string[];
  originalPriceEgp: number;
  partnerDiscountPercent: number;
  discountedPriceEgp?: number;
  savingsEgp?: number;
  promoCode?: string | null;
  rating?: number;
  reviewsCount?: number;
  inStock: boolean;
  isActive: boolean;
  imageUrl?: string;
}

export interface CareBundle {
  id?: string;
  _id?: string;
  titleAr: string;
  titleEn: string;
  descAr?: string;
  descEn?: string;
  nameAr?: string;
  nameEn?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  productIds?: string[];
  products?: CareProduct[];
  originalPriceEgp?: number;
  bundlePriceEgp: number;
  savingsEgp?: number;
  discountPercent?: number;
  isActive?: boolean;
}

export type CareOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipping'
  | 'delivered'
  | 'cancelled';

export interface CareOrderItem {
  id?: string;
  _id?: string;
  orderId?: string;
  productId?: string;
  product?: CareProduct;
  productNameAr?: string;
  productNameEn?: string;
  nameAr?: string;
  nameEn?: string;
  quantity: number;
  unitOriginalPriceEgp?: number;
  unitDiscountedPriceEgp?: number;
  unitPriceEgp?: number;
  priceEgp?: number;
  lineTotalEgp?: number;
  totalEgp?: number;
}

export interface CareOrder {
  id?: string;
  _id?: string;
  orderNumber?: string;
  patientId?: string;
  customerName?: string;
  patient?: {
    id?: string;
    name?: string;
    phone?: string;
    email?: string;
  };
  user?: {
    id?: string;
    _id?: string;
    name?: string;
    fullName?: string;
    email?: string;
    phone?: string;
  };
  items: CareOrderItem[];
  status: CareOrderStatus;
  deliveryAddress?: string;
  shippingAddress?: string;
  address?: string;
  city?: string;
  phone?: string;
  notes?: string | null;
  promoCode?: string | null;
  subtotalEgp?: number;
  discountEgp?: number;
  savingsEgp?: number;
  deliveryFeeEgp?: number;
  totalEgp: number;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
