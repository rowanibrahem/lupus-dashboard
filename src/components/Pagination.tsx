'use client';

import React from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (nextPage: number) => void;
}

export default function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1 && !total) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE6F3] px-4 py-3 bg-white rounded-b-2xl">
      <div className="text-xs text-gray-500">
        صفحة <span className="font-bold text-[#1A1523]">{page}</span> من{' '}
        <span className="font-bold text-[#1A1523]">{Math.max(1, totalPages)}</span>
        {typeof total === 'number' && (
          <span className="mr-2 text-gray-400">(الإجمالي: {total})</span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-lg border border-[#EAE6F3] bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-purple-50 hover:text-[#5405BA] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
          السابق
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 rounded-lg border border-[#EAE6F3] bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-purple-50 hover:text-[#5405BA] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          التالي
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
