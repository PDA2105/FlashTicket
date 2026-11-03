import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, ArrowUpDown, DollarSign, RotateCcw } from 'lucide-react';
import { useDebounce } from '../../../hooks/useDebounce';

const SORT_OPTIONS = [
  { label: 'Mới đăng tải gần đây', value: 'createdat_desc' },
  { label: 'Sắp diễn ra nhất', value: 'startdate_asc' },
  { label: 'Giá vé: Thấp đến Cao', value: 'price_asc' },
  { label: 'Giá vé: Cao đến Thấp', value: 'price_desc' },
];

export const EventFilterBar: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Đọc trạng thái ban đầu từ URL Search Params
  const initialSearch = searchParams.get('searchTerm') || '';
  const initialSortBy = searchParams.get('sortBy') || 'createdat_desc';
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);

  // Áp dụng Debounce 400ms cho ô tìm kiếm
  const debouncedSearchTerm = useDebounce(searchTerm, 400);

  // Đồng bộ ô tìm kiếm sau khi debounce vào URL
  useEffect(() => {
    // Chỉ cập nhật nếu giá trị debounced khác với URL hiện tại
    const currentUrlSearch = searchParams.get('searchTerm') || '';
    if (debouncedSearchTerm.trim() !== currentUrlSearch) {
      const currentParams = new URLSearchParams(searchParams);
      if (debouncedSearchTerm.trim()) {
        currentParams.set('searchTerm', debouncedSearchTerm.trim());
      } else {
        currentParams.delete('searchTerm');
      }
      currentParams.set('pageIndex', '1'); // Reset về trang 1 khi lọc
      setSearchParams(currentParams);
    }
  }, [debouncedSearchTerm, searchParams, setSearchParams]);

  // Đồng bộ nếu URL thay đổi từ bên ngoài (ví dụ gõ thanh search trên Navbar)
  useEffect(() => {
    const urlSearch = searchParams.get('searchTerm') || '';
    if (urlSearch !== searchTerm) {
      setSearchTerm(urlSearch);
    }
  }, [searchParams]);

  // Xử lý thay đổi tiêu chí Sắp xếp
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSortBy(value);
    const currentParams = new URLSearchParams(searchParams);
    currentParams.set('sortBy', value);
    currentParams.set('pageIndex', '1');
    setSearchParams(currentParams);
  };

  // Xử lý áp dụng lọc khoảng giá
  const handlePriceApply = (e: React.FormEvent) => {
    e.preventDefault();
    const currentParams = new URLSearchParams(searchParams);
    if (minPrice) {
      currentParams.set('minPrice', minPrice);
    } else {
      currentParams.delete('minPrice');
    }

    if (maxPrice) {
      currentParams.set('maxPrice', maxPrice);
    } else {
      currentParams.delete('maxPrice');
    }
    currentParams.set('pageIndex', '1');
    setSearchParams(currentParams);
  };

  // Xóa toàn bộ bộ lọc
  const handleResetFilters = () => {
    setSearchTerm('');
    setSortBy('createdat_desc');
    setMinPrice('');
    setMaxPrice('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(
    searchParams.get('searchTerm') ||
    (searchParams.get('sortBy') && searchParams.get('sortBy') !== 'createdat_desc') ||
    searchParams.get('minPrice') ||
    searchParams.get('maxPrice')
  );

  return (
    <div className="bg-white rounded-lg border border-[#E4E4E7] p-4 mb-6 shadow-none">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* 1. Ô tìm kiếm với Debounce */}
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên sự kiện, nghệ sĩ, địa điểm..."
            className="w-full pl-9 pr-3 py-2 bg-[#F4F4F5] border border-transparent rounded-md text-sm text-[#18181B] placeholder-[#71717A] focus:outline-none focus:bg-white focus:border-[#2DC275] transition-colors"
          />
        </div>

        {/* 2. Dropdown sắp xếp */}
        <div className="md:col-span-3 relative">
          <ArrowUpDown className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
          <select
            value={sortBy}
            onChange={handleSortChange}
            className="w-full pl-9 pr-3 py-2 bg-[#F4F4F5] border border-transparent rounded-md text-sm text-[#18181B] focus:outline-none focus:bg-white focus:border-[#2DC275] transition-colors appearance-none cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Lọc khoảng giá & Nút áp dụng */}
        <form onSubmit={handlePriceApply} className="md:col-span-4 flex items-center gap-2">
          <div className="relative flex-1">
            <DollarSign className="w-3.5 h-3.5 text-[#71717A] absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Giá từ"
              className="w-full pl-6 pr-2 py-2 bg-[#F4F4F5] border border-transparent rounded-md text-xs text-[#18181B] focus:outline-none focus:bg-white focus:border-[#2DC275]"
            />
          </div>
          <span className="text-[#71717A] text-xs">-</span>
          <div className="relative flex-1">
            <DollarSign className="w-3.5 h-3.5 text-[#71717A] absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Đến"
              className="w-full pl-6 pr-2 py-2 bg-[#F4F4F5] border border-transparent rounded-md text-xs text-[#18181B] focus:outline-none focus:bg-white focus:border-[#2DC275]"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-2 bg-[#18181B] text-white hover:bg-black rounded-md text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            Lọc
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              title="Đặt lại bộ lọc"
              className="p-2 text-[#71717A] hover:text-[#DC2626] hover:bg-[#FEE2E2] rounded-md transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

