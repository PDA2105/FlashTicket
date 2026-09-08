import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RefreshCw, AlertCircle, Sparkles, Filter } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import type { EventSummaryDto } from '../types/event.types';
import { EventCard } from '../components/EventCard';

const CATEGORIES = [
  'Tất cả',
  'Âm nhạc & Concert',
  'Thể thao',
  'Sân khấu & Kịch',
  'Hội thảo & Workshop',
  'Lễ hội',
];

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearchTerm = searchParams.get('searchTerm') || '';

  const [events, setEvents] = useState<EventSummaryDto[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState<string>(urlSearchTerm);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');

  const fetchEvents = useCallback(async (searchQuery = '') => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await eventApi.getEvents({
        pageIndex: 1,
        pageSize: 12,
        searchTerm: searchQuery || undefined,
      });
      setEvents(response?.items || []);
      setTotalCount(response?.totalCount || 0);
    } catch (err) {
      setError('Không thể kết nối đến máy chủ Backend. Vui lòng đảm bảo Web API đang chạy tại port 5213.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents(urlSearchTerm);
    setSearchInput(urlSearchTerm);
  }, [urlSearchTerm, fetchEvents]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchParams({ searchTerm: searchInput.trim() });
    } else {
      setSearchParams({});
    }
    fetchEvents(searchInput.trim());
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7]">
      {/* 1. Hero & Search Section */}
      <section className="bg-white border-b border-[#E4E4E7] py-10 sm:py-14">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider bg-[#EAFBF2] text-[#2DC275] mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Nền tảng bán vé trực tuyến
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#000000] tracking-tight leading-tight">
              Khám phá & Săn vé sự kiện đỉnh cao
            </h1>
            <p className="mt-3 text-base text-[#71717A]">
              Hàng ngàn sự kiện âm nhạc, thể thao và giải trí hấp dẫn. Đặt chỗ tức thì, giữ vé an toàn với công nghệ xử lý giao dịch tốc độ cao.
            </p>

            {/* Khung tìm kiếm chính */}
            <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm theo tên sự kiện, ca sĩ, địa điểm..."
                  className="w-full pl-11 pr-4 py-3 bg-[#F4F4F5] border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#71717A] focus:outline-none focus:bg-white focus:border-[#2DC275] transition-all"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-md text-sm font-bold bg-[#2DC275] hover:bg-[#26AD67] text-[#000000] transition-colors shrink-0 shadow-none active:scale-[0.98]"
              >
                Tìm kiếm vé
              </button>
            </form>

            {/* Category Filter Pills (Section 24 trong Ai_rule_UI.md) */}
            <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <span className="text-xs font-semibold text-[#71717A] flex items-center gap-1 shrink-0 mr-1">
                <Filter className="w-3.5 h-3.5" /> Chủ đề:
              </span>
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-[#000000] text-white'
                        : 'bg-[#F4F4F5] text-[#18181B] hover:bg-[#E4E4E7]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Main Discovery Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Section Header (Section 27 trong Ai_rule_UI.md) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4 pb-4 border-b border-[#E4E4E7]">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#000000] tracking-tight">
              Sự kiện nổi bật
            </h2>
            <p className="mt-1 text-sm text-[#71717A]">
              Các chương trình và concert đang mở bán vé chính thức
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#71717A]">
              Tổng số: <strong className="text-[#18181B]">{totalCount} sự kiện</strong>
            </span>
            <button
              onClick={() => fetchEvents(urlSearchTerm)}
              disabled={isLoading}
              title="Làm mới dữ liệu từ API"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white border border-[#E4E4E7] text-[#18181B] hover:bg-[#F4F4F5] transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#2DC275]' : ''}`} />
              Làm mới
            </button>
          </div>
        </div>

        {/* Loading State Skeleton (Section 3.1 cong_nghe.md) */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="bg-white rounded-lg border border-[#E4E4E7] p-3 animate-pulse">
                <div className="aspect-video w-full bg-[#E4E4E7] rounded-md mb-3" />
                <div className="h-5 bg-[#E4E4E7] rounded w-3/4 mb-2" />
                <div className="h-4 bg-[#F4F4F5] rounded w-1/2 mb-3" />
                <div className="h-8 bg-[#F4F4F5] rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="max-w-lg mx-auto bg-white border border-[#DC2626] rounded-lg p-6 text-center shadow-sm">
            <div className="w-12 h-12 rounded-full bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#18181B]">Không thể kết nối đến Backend</h3>
            <p className="text-xs text-[#71717A] mt-1.5 leading-relaxed">{error}</p>
            <div className="mt-5">
              <button
                onClick={() => fetchEvents(urlSearchTerm)}
                className="px-4 py-2 rounded-md text-xs font-bold bg-[#000000] text-white hover:bg-[#27272A] transition-colors"
              >
                Thử lại kết nối
              </button>
            </div>
          </div>
        )}

        {/* Success Grid */}
        {!isLoading && !error && events.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && events.length === 0 && (
          <div className="text-center py-16 bg-white rounded-lg border border-[#E4E4E7] max-w-md mx-auto">
            <h3 className="text-base font-bold text-[#18181B]">Chưa có sự kiện nào</h3>
            <p className="text-xs text-[#71717A] mt-1">
              Không tìm thấy sự kiện phù hợp với từ khóa của bạn.
            </p>
            {urlSearchTerm && (
              <button
                onClick={() => setSearchParams({})}
                className="mt-4 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#18181B] transition-colors"
              >
                Xóa bộ lọc tìm kiếm
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
