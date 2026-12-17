import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { User } from '@/types';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://lupus-care-api.onrender.com/api/v1';
// 'http://localhost:5000/api/v1';

const ACCESS_TOKEN_KEY = 'lupus_admin_access_token';
const REFRESH_TOKEN_KEY = 'lupus_admin_refresh_token';
const USER_KEY = 'lupus_admin_user';

export const tokenStorage = {
  getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },
  getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  getUser(): User | null {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },
  setSession(accessToken: string, refreshToken?: string | null, user?: User | null) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  },
  clearSession() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export function extractApiError(error: unknown, fallback = 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى'): string {
  if (!error) return fallback;

  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string | string[];
          error?: string;
          errors?: Array<{ message?: string; msg?: string }>;
        }
      | undefined;

    if (data) {
      if (Array.isArray(data.message) && data.message.length > 0) {
        return data.message.join('، ');
      }
      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message;
      }
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        const msgs = data.errors.map((e) => e.message || e.msg).filter(Boolean);
        if (msgs.length > 0) return msgs.join('، ');
      }
      if (typeof data.error === 'string' && data.error.trim()) {
        return data.error;
      }
    }

    if (error.code === 'ERR_NETWORK') {
      return 'تعذر الاتصال بالخادم، تأكد من تشغيل الباك اند';
    }
    if (error.response?.status === 403) {
      return 'ليس لديك صلاحية لتنفيذ هذا الإجراء';
    }
    if (error.response?.status === 404) {
      return 'العنصر المطلوب غير موجود';
    }
    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string> | null = null;

function forceLogoutRedirect() {
  tokenStorage.clearSession();
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    window.location.href = '/login';
  }
}

async function performTokenRefresh(): Promise<string> {
  const refreshToken = tokenStorage.getRefreshToken();
  const response = await axios.post(
    `${API_BASE_URL}/auth/refresh`,
    refreshToken ? { refreshToken } : {},
    {
      headers: { 'Content-Type': 'application/json' },
      withCredentials: true,
    }
  );

  const payload = response.data?.data ?? response.data;
  const newAccessToken: string | undefined =
    payload?.tokens?.accessToken || payload?.accessToken || payload?.token;
  const newRefreshToken: string | undefined =
    payload?.tokens?.refreshToken || payload?.refreshToken;

  if (!newAccessToken) {
    throw new Error('لم يتم استلام توكن جديد');
  }

  tokenStorage.setSession(newAccessToken, newRefreshToken);
  return newAccessToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (!originalRequest || status !== 401) {
      return Promise.reject(error);
    }

    const reqUrl = originalRequest.url || '';
    if (reqUrl.includes('/auth/login') || reqUrl.includes('/auth/refresh')) {
      return Promise.reject(error);
    }

    if (originalRequest._retry) {
      forceLogoutRedirect();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = performTokenRefresh().finally(() => {
          refreshPromise = null;
        });
      }

      const newToken = await refreshPromise;
      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
      }
      return api(originalRequest);
    } catch (refreshError) {
      forceLogoutRedirect();
      return Promise.reject(refreshError);
    }
  }
);

export default api;
