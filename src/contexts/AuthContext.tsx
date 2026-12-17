'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api, { extractApiError, tokenStorage } from '@/lib/api';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const storedToken = tokenStorage.getAccessToken();
    const storedUser = tokenStorage.getUser();

    if (storedToken && storedUser && storedUser.role === 'ADMIN') {
      setUser(storedUser);
    } else {
      tokenStorage.clearSession();
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const payload = response.data?.data ?? response.data;

      const accessToken: string | undefined =
        payload?.tokens?.accessToken || payload?.accessToken || payload?.token;
      const refreshToken: string | undefined =
        payload?.tokens?.refreshToken || payload?.refreshToken;
      const loggedUser: User | undefined = payload?.user;

      if (!accessToken || !loggedUser) {
        throw new Error('استجابة تسجيل الدخول غير مكتملة من الخادم');
      }

      if (loggedUser.role !== 'ADMIN') {
        tokenStorage.clearSession();
        throw new Error('هذا الحساب ليس حساب أدمن (ADMIN) ولا يملك صلاحية الدخول');
      }

      tokenStorage.setSession(accessToken, refreshToken, loggedUser);
      setUser(loggedUser);
    } catch (error) {
      throw new Error(extractApiError(error, 'فشل تسجيل الدخول، تحقق من البيانات'));
    }
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clearSession();
    setUser(null);
    router.replace('/login');
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user && user.role === 'ADMIN'),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
