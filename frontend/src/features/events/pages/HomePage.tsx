import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, CalendarX2 } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import type { EventSummaryDto, PagedResult } from '../types/event.types';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { EventFilterBar } from '../components/EventFilterBar';
import { CategoryTabs } from '../components/CategoryTabs';
import { TrendingEventsSection } from '../components/TrendingEventsSection';
import { Pagination } from '../../../components/common/Pagination';

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [eventsData, setEventsData] = useState<PagedResult<EventSummaryDto>>({
    items: [],
    pageIndex: 1,
    pageSize: 8,
    totalCount: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Trích xuất các tham số từ URL Search Params
  const pageIndex = Number(searchParams.get('pageIndex')) || 1;
  const searchTerm = searchParams.get('searchTerm') || undefined;
  const category = searchParams.get('category') || undefined;
  const sortBy = searchParams.get('sortBy') || 'createdat_desc';
  const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined;
  const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined;

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await eventApi.getEvents({
        pageIndex,
        pageSize: 8,
        searchTerm,
        category,
        sortBy,
        minPrice,
        maxPrice,
      });
      setEventsData(response);
    } catch {
      setError('Không thể tải danh sách sự kiện vào lúc này. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau ít phút.');
    } finally {
      setIsLoading(false);
    }
  }, [pageIndex, searchTerm, category, sortBy, minPrice, maxPrice]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Xử lý chuyển trang và đồng bộ lên URL
  const handlePageChange = (newPage: number) => {
    const currentParams = new URLSearchParams(searchParams);
    currentParams.set('pageIndex', newPage.toString());
    setSearchParams(currentParams);
    window.scrollTo({ top: 380, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7]">
      {/* 1. Hero Banner Section */}
      <section className="bg-white border-b border-[#E4E4E7] py-10 sm:py-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider bg-[#EAFBF2] text-[#2DC275] mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Nền tảng bán vé trực tuyến FlashTicket
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-4xl font-extrabold text-[#000000] tracking-tight leading-tight">
              Khám phá & Săn vé sự kiện đỉnh cao
            </h1>
            <p className="mt-3 text-base text-[#71717A]">
              Hàng ngàn sự kiện âm nhạc, thể thao và giải trí hấp dẫn. Đặt chỗ tức thì, giữ vé an toàn với công nghệ xử lý giao dịch tốc độ cao.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Main Event Catalog Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Top 5 Xu hướng sự kiện bán chạy nhất hôm nay */}
        <TrendingEventsSection />

        {/* Thanh chọn Danh mục trực quan (Tất cả, Âm nhạc, Thể thao, Sân khấu và nghệ thuật, Hội thảo và workshop) */}
        <div className="mt-2">
          <h2 className="text-xl font-bold text-[#000000] mb-3">Danh mục sự kiện</h2>
          <CategoryTabs />
        </div>

        {/* Bộ lọc nâng cao (Search, Price, Sort) */}
        <EventFilterBar />

        {/* Trạng thái thông báo lỗi */}
        {error && (
          <div className="bg-[#FEE2E2] border border-[#FCA5A5] rounded-lg p-4 mb-6 text-sm text-[#DC2626]">
            {error}
          </div>
        )}

        {/* Grid Sự kiện */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, index) => (
              <EventCardSkeleton key={index} />
            ))}
          </div>
        ) : eventsData.items.length === 0 ? (
          /* Empty State khi không tìm thấy kết quả */
          <div className="bg-white rounded-lg border border-[#E4E4E7] p-12 text-center max-w-lg mx-auto">
            <CalendarX2 className="w-12 h-12 text-[#A1A1AA] mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#18181B]">Không tìm thấy sự kiện phù hợp</h3>
            <p className="text-xs text-[#71717A] mt-1.5 leading-relaxed">
              Hãy thử chọn danh mục khác, thay đổi từ khóa hoặc xóa bớt tiêu chí lọc để xem thêm các sự kiện đang mở bán.
            </p>
          </div>
        ) : (
          /* Render Danh sách Thẻ sự kiện */
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {eventsData.items.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {/* Phân trang */}
            <Pagination
              pageIndex={eventsData.pageIndex}
              totalPages={eventsData.totalPages}
              totalCount={eventsData.totalCount}
              pageSize={eventsData.pageSize}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </section>
    </div>
  );
};
