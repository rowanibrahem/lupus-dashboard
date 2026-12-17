'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail, ShieldAlert, FlaskConical, ShoppingBag, CalendarCheck2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export default function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isLoading, isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('تم تسجيل الدخول بنجاح');
      router.replace('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'فشل تسجيل الدخول';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F4FC] p-4 sm:p-6 lg:p-8 items-center justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-[2rem] bg-white shadow-2xl shadow-purple-950/10 border border-purple-100/80 overflow-hidden">
        {/* Form Side */}
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
          <div className="flex flex-col items-center lg:items-start text-center lg:text-right mb-8">
            <div className="h-20 w-20 rounded-2xl bg-[#FAF6FF] border border-purple-100 p-2 flex items-center justify-center shadow-sm mb-4">
              <img
                src="/logo.png"
                alt="Lupus Care"
                className="h-full w-full object-contain"
              />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#181124]">
              مرحباً بعودتك
            </h1>
            <p className="text-sm text-gray-500 mt-1.5">
              سجل الدخول للوصول إلى لوحة تحكم إدارة <span className="font-bold text-[#5405BA]">Lupus Care</span>
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800">
              <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@lupuscare.com"
                  className="w-full rounded-2xl border border-purple-100 bg-[#FAF8FF] pr-11 pl-4 py-3.5 text-sm text-left outline-none focus:border-[#7E22CE] focus:bg-white focus:ring-4 focus:ring-purple-500/10 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-purple-100 bg-[#FAF8FF] pr-11 pl-11 py-3.5 text-sm text-left outline-none focus:border-[#7E22CE] focus:bg-white focus:ring-4 focus:ring-purple-500/10 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#5405BA] p-1"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-gradient-to-l from-[#5405BA] via-[#8E24E5] to-[#C840E9] py-4 text-sm font-extrabold text-white shadow-lg shadow-purple-600/25 hover:shadow-xl hover:shadow-purple-600/30 hover:opacity-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول إلى اللوحة'}
            </button>
          </form>
        </div>

        {/* Branded Showcase Side */}
        <div className="hidden lg:flex lg:col-span-6 relative bg-gradient-to-br from-[#5405BA] via-[#8420DF] to-[#D946EF] p-12 flex-col justify-between text-white overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[#E056FD]/25 blur-3xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-4 py-1.5 text-xs font-bold border border-white/20">
              Lupus Care Admin Portal
            </span>
            <h2 className="text-3xl font-extrabold leading-snug mt-6">
              إدارة متكاملة لخدمات مرضى الذئبة الحمراء
            </h2>
            <p className="text-sm text-purple-100 mt-3 leading-relaxed">
              تحكم كامل في معامل التحاليل المعتمدة، الحجوزات المنزلية، ومتجر العناية والباقات من مكان واحد.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-3 mt-8">
            <div className="flex items-center gap-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
              <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">إدارة المعامل والتحاليل</p>
                <p className="text-xs text-purple-100">استيراد جماعي سريع للتحاليل عبر CSV</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
              <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">متابعة حجوزات المرضى</p>
                <p className="text-xs text-purple-100">تحديث لحظي لحالة العينات والنتائج</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
              <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">متجر العناية والطلبات</p>
                <p className="text-xs text-purple-100">إدارة المنتجات الآمنة والباقات والطلبات</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
