import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Search,
  MapPin,
  Calendar,
  Ticket,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Tag,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { resaleApi } from '../api/resaleApi';
import type { ResaleEventSummary } from '../types/resale.types';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';

export const ResaleMarketPage: React.FC = () => {
  const [events, setEvents] = useState<ResaleEventSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<'all' | 'hcm' | 'hn'>('all');

  const fetchResaleEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await resaleApi.getResaleEvents();
      setEvents(data);
    } catch {
      setError('Không thể tải danh sách sự kiện trên sàn Resale. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResaleEvents();
  }, [fetchResaleEvents]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      // 1. Location filter
      if (selectedLocation === 'hcm' && !ev.location.toLowerCase().includes('hồ chí minh') && !ev.location.toLowerCase().includes('hcm') && !ev.location.toLowerCase().includes('sài gòn')) {
        return false;
      }
      if (selectedLocation === 'hn' && !ev.location.toLowerCase().includes('hà nội') && !ev.location.toLowerCase().includes('hn')) {
        return false;
      }

      // 2. Search term
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        return ev.eventTitle.toLowerCase().includes(term) || ev.location.toLowerCase().includes(term);
      }

      return true;
    });
  }, [events, selectedLocation, searchTerm]);

  return (
    <div className="min-h-screen bg-[#F7F7F7]">
      {/* Hero Section Banner (Ticketbox Style) */}
      <div className="bg-[#000000] text-white py-12 sm:py-16 border-b border-[#27272A] relative overflow-hidden">
        {/* Glow ambient background effect */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#2DC275]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2DC275]/20 border border-[#2DC275]/40 text-[#2DC275] text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Sàn Giao Dịch Vé Chuyển Nhượng Chính Chủ
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Mua Bán Lại Vé Sự Kiện <br />
              <span className="text-[#2DC275]">An Toàn &amp; Minh Bạch 100%</span>
            </h1>

            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
              Nền tảng chuyển nhượng vé chính chủ đầu tiên tại Việt Nam với cơ chế bảo chứng tuyệt đối:
              Hệ thống tự động hủy mã QR của người bán và cấp mã QR hoàn toàn mới cho người mua, triệt tiêu mọi rủi ro vé giả hoặc trùng lặp.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/my-tickets"
                className="px-6 py-3 rounded-xl font-extrabold text-xs text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center gap-2 shadow-lg shadow-[#2DC275]/20 cursor-pointer active:scale-[0.98]"
              >
                <Tag className="w-4 h-4" />
                <span>Đăng bán vé của tôi</span>
              </Link>

              <div className="flex items-center gap-4 text-xs text-[#A1A1AA] pl-2">
                <span className="flex items-center gap-1.5 text-white font-medium">
                  <ShieldCheck className="w-4 h-4 text-[#2DC275]" /> 100% Vé chính chủ
                </span>
                <span className="flex items-center gap-1.5 text-white font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#2DC275]" /> Cấp mã QR mới tức thì
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Filter and Search Bar */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E4E4E7] shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Location Tabs */}
          <div className="flex items-center gap-2 bg-[#F4F4F5] p-1 rounded-xl w-full md:w-auto">
            <button
              type="button"
              onClick={() => setSelectedLocation('all')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedLocation === 'all'
                  ? 'bg-white text-[#000000] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#000000]'
              }`}
            >
              Tất cả khu vực
            </button>
            <button
              type="button"
              onClick={() => setSelectedLocation('hcm')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedLocation === 'hcm'
                  ? 'bg-white text-[#2DC275] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#000000]'
              }`}
            >
              TP. Hồ Chí Minh
            </button>
            <button
              type="button"
              onClick={() => setSelectedLocation('hn')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedLocation === 'hn'
                  ? 'bg-white text-[#2DC275] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#000000]'
              }`}
            >
              Hà Nội
            </button>
          </div>

          {/* Search Box & Refresh */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm tên sự kiện, ca sĩ, địa điểm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E4E4E7] text-xs text-[#18181B] placeholder-[#A1A1AA] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275] transition-all bg-[#FAFAFA]"
              />
            </div>

            <button
              type="button"
              onClick={fetchResaleEvents}
              disabled={isLoading}
              className="p-2.5 bg-white border border-[#E4E4E7] rounded-xl text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer shadow-2xs"
              title="Làm mới danh sách"
            >
              <RefreshCw className={`w-4 h-4 text-[#2DC275] ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#E4E4E7] p-5 animate-pulse space-y-4"
              >
                <div className="h-40 bg-[#E4E4E7] rounded-xl" />
                <div className="h-4 w-32 bg-[#E4E4E7] rounded" />
                <div className="h-6 w-3/4 bg-[#E4E4E7] rounded" />
                <div className="h-4 w-1/2 bg-[#E4E4E7] rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="p-8 text-center bg-white rounded-2xl border border-[#FCA5A5] text-[#DC2626] space-y-3">
            <p className="text-sm font-bold">{error}</p>
            <button
              type="button"
              onClick={fetchResaleEvents}
              className="px-4 py-2 bg-[#DC2626] text-white rounded-lg text-xs font-bold hover:bg-[#B91C1C] transition-colors"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredEvents.length === 0 && (
          <div className="p-16 text-center bg-white rounded-2xl border border-[#E4E4E7] space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mx-auto">
              <Ticket className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#000000]">
                {searchTerm
                  ? 'Không tìm thấy sự kiện nào phù hợp với từ khóa'
                  : 'Hiện chưa có vé bán lại nào trên sàn'}
              </h3>
              <p className="text-xs text-[#71717A] mt-1.5 max-w-md mx-auto">
                Bạn đang sở hữu vé nhưng bận lịch không thể tham gia? Hãy đăng bán lại vé ngay để nhượng lại cho người khác!
              </p>
            </div>
            <Link
              to="/my-tickets"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#2DC275] hover:bg-[#26AD67] text-[#000000] text-xs font-extrabold rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Tag className="w-4 h-4" />
              <span>Đăng bán vé ngay</span>
            </Link>
          </div>
        )}

        {/* Event Cards Grid (Ticketbox Style) */}
        {!isLoading && !error && filteredEvents.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => (
              <div
                key={ev.eventId}
                className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden hover:border-[#27272A] hover:shadow-md transition-all flex flex-col group"
              >
                {/* Event Thumbnail Placeholder / Banner */}
                <div className="h-44 bg-gradient-to-br from-[#18181B] to-[#27272A] p-5 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#2DC275]/10 rounded-full blur-2xl" />

                  <div className="flex items-center justify-between z-10">
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#2DC275] text-[#000000] shadow-xs flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {ev.availableResaleTicketsCount} vé đang bán lại
                    </span>
                  </div>

                  <div className="z-10">
                    <span className="text-[11px] font-bold text-[#2DC275] uppercase tracking-wider block">
                      Vé chuyển nhượng chính chủ
                    </span>
                    <h3 className="text-base font-extrabold text-white line-clamp-2 mt-0.5 group-hover:text-[#2DC275] transition-colors">
                      {ev.eventTitle}
                    </h3>
                  </div>
                </div>

                {/* Event Body Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2 text-xs text-[#71717A]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#2DC275] shrink-0" />
                      <span className="font-medium text-[#18181B]">
                        {formatDateTime(ev.startTime)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#71717A] shrink-0" />
                      <span className="line-clamp-1">{ev.location}</span>
                    </div>
                  </div>

                  {/* Pricing & CTA */}
                  <div className="pt-4 border-t border-[#F4F4F5] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                        Giá pass lại từ
                      </span>
                      <span className="text-base font-extrabold text-[#000000]">
                        {formatCurrency(ev.minResalePrice)}
                      </span>
                    </div>

                    <Link
                      to={`/resale-tickets/${ev.eventId}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all group-hover:gap-2 shadow-xs"
                    >
                      <span>Xem danh sách vé</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

