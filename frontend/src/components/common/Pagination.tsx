import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  pageIndex: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  pageIndex,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  // Tính số thứ tự bản ghi bắt đầu và kết thúc
  const startItem = (pageIndex - 1) * pageSize + 1;
  const endItem = Math.min(pageIndex * pageSize, totalCount);

  // Sinh danh sách các số trang cần hiển thị
  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, pageIndex - Math.floor(maxVisible / 2));
    const end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-4 border-t border-[#E4E4E7]">
      <div className="text-xs text-[#71717A]">
        Hiển thị <span className="font-bold text-[#18181B]">{startItem}</span> -{' '}
        <span className="font-bold text-[#18181B]">{endItem}</span> trên tổng số{' '}
        <span className="font-bold text-[#18181B]">{totalCount}</span> sự kiện
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(pageIndex - 1)}
          disabled={pageIndex <= 1}
          className="inline-flex items-center justify-center p-2 rounded-md border border-[#E4E4E7] bg-white text-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {getPageNumbers().map((num) => (
          <button
            key={num}
            onClick={() => onPageChange(num)}
            className={`min-w-[36px] h-9 px-2 text-xs font-bold rounded-md transition-colors cursor-pointer ${
              num === pageIndex
                ? 'bg-[#2DC275] text-[#000000]'
                : 'bg-white border border-[#E4E4E7] text-[#18181B] hover:bg-[#F4F4F5]'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          onClick={() => onPageChange(pageIndex + 1)}
          disabled={pageIndex >= totalPages}
          className="inline-flex items-center justify-center p-2 rounded-md border border-[#E4E4E7] bg-white text-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

