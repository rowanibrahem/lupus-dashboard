import React, { Suspense } from 'react';
import DashboardShell from '@/components/DashboardShell';

function DashboardFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F7FC]">
      <div className="h-10 w-10 rounded-full border-4 border-purple-200 border-t-[#5405BA] animate-spin" />
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
