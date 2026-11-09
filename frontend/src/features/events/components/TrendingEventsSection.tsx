import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Calendar, Ticket, TrendingUp } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import type { TrendingEventDto } from '../types/event.types';
import {
  formatCurrency,
  formatEventDate,
  extractEventImage,
  getEventSaleStatus,
  DEFAULT_EVENT_IMAGE,
} from '../../../utils/formatters';

export const TrendingEventsSection: React.FC = () => {
  const [trendingEvents, setTrendingEvents] = useState<TrendingEventDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    const fetchTrending = async () => {
      try {
        const data = await eventApi.getTrendingEvents(5);
        if (isMounted) {
          setTrendingEvents(data || []);
        }
      } catch {
        // Fallback im lặng nếu API trending gặp lỗi để không làm đứt đoạn trang chính
        if (isMounted) {
          setTrendingEvents([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchTrending();
    return () => {
      isMounted = false;
    };
  }, []);

  if (!isLoading && trendingEvents.length === 0) {
    return null;
  }

  return (
    <section className="mb-10">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-[#FFF1F2] text-[#E11D48] mb-1.5">
            <Flame className="w-3.5 h-3.5 fill-[#E11D48]" />
            Bảng xếp hạng xu hướng
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#000000] tracking-tight flex items-center gap-2">
            Top 5 Show Bán Chạy Nhất Hôm Nay
          </h2>
          <p className="text-xs sm:text-sm text-[#71717A] mt-1">
            Những sự kiện bùng nổ có doanh thu và tốc độ săn vé cao nhất trong ngày
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-[#71717A]">
          <TrendingUp className="w-4 h-4 text-[#2DC275]" />
          Cập nhật liên tục theo thời gian thực
        </div>
      </div>

      {/* Grid 5 Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-lg border border-[#E4E4E7] overflow-hidden animate-pulse flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#E4E4E7]" />
              <div className="p-3 space-y-2 flex-1">
                <div className="h-4 bg-[#E4E4E7] rounded w-3/4" />
                <div className="h-3 bg-[#F4F4F5] rounded w-1/2" />
                <div className="h-4 bg-[#E4E4E7] rounded w-1/3 mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {trendingEvents.map((event, index) => {
            const imageUrl = extractEventImage(event.description);
            const saleStatusInfo = getEventSaleStatus(event);
            const rank = index + 1;

            return (
              <Link
                key={event.id}
                to={`/events/${event.id}`}
                className={`group relative bg-white rounded-lg border transition-all duration-200 flex flex-col overflow-hidden hover:shadow-md hover:-translate-y-0.5 cursor-pointer ${
                  rank === 1
                    ? 'border-[#2DC275] ring-2 ring-[#2DC275]/20 shadow-sm'
                    : 'border-[#E4E4E7] hover:border-[#18181B]'
                }`}
              >
                {/* Image Container with Rank Badge */}
                <div className="relative aspect-[16/10] w-full bg-[#27272A] overflow-hidden">
                  <img
                    src={imageUrl}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_EVENT_IMAGE;
                    }}
                  />

                  {/* Rank Number Badge */}
                  <div className="absolute top-2 left-2 z-10">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-md font-black text-xs shadow-md ${
                        rank === 1
                          ? 'bg-[#2DC275] text-[#000000] ring-2 ring-white'
                          : rank === 2
                          ? 'bg-[#E2E8F0] text-[#1E293B] ring-1 ring-white'
                          : rank === 3
                          ? 'bg-[#FFEDD5] text-[#9A3412] ring-1 ring-white'
                          : 'bg-black/75 text-white backdrop-blur-xs'
                      }`}
                    >
                      #{rank}
                    </span>
                  </div>

                  {/* Sales Status Tag */}
                  <div className="absolute top-2 right-2 z-10">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold backdrop-blur-xs shadow-xs ${saleStatusInfo.badgeClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${saleStatusInfo.dotClass}`} />
                      {saleStatusInfo.label}
                    </span>
                  </div>

                  {/* Shading gradient at bottom */}
                  <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/60 to-transparent" />

                  {/* Tickets sold counter on image */}
                  {event.soldCount > 0 && (
                    <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[11px] text-white font-medium">
                      <span className="flex items-center gap-1 drop-shadow-xs">
                        <Ticket className="w-3 h-3 text-[#2DC275]" />
                        Đã bán: <b className="text-[#2DC275] font-bold">{event.soldCount}</b> vé
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-[#000000] line-clamp-2 leading-snug group-hover:text-[#2DC275] transition-colors">
                      {event.title}
                    </h3>

                    <div className="mt-2 flex items-center gap-1 text-[11px] text-[#71717A]">
                      <Calendar className="w-3 h-3 text-[#2DC275] shrink-0" />
                      <span className="line-clamp-1">{formatEventDate(event.startTime)}</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#F4F4F5] flex items-center justify-between">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-[#A1A1AA] block leading-none">
                        Từ
                      </span>
                      <span className="text-xs font-black text-[#000000] mt-0.5 block">
                        {formatCurrency(event.minPrice)}
                      </span>
                    </div>

                    <span className="text-[11px] font-bold text-[#2DC275] group-hover:underline">
                      Săn vé →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};

