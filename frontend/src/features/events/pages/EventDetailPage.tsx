import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Clock,
  ArrowLeft,
  Share2,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { eventApi } from '../api/eventApi';
import type { EventDetailDto } from '../types/event.types';
import { TicketSelector } from '../components/TicketSelector';
import { useTicketRealtime } from '../hooks/useTicketRealtime';
import { orderApi } from '../../orders/api/orderApi';
import { useAuthStore } from '../../auth/stores/authStore';
import {
  formatDateTime,
  formatEventDate,
  formatCurrency,
  extractEventImage,
  getCleanDescription,
  getEventSaleStatus,
  parseUtcDate,
  DEFAULT_EVENT_IMAGE,
} from '../../../utils/formatters';

export const EventDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [event, setEvent] = useState<EventDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // State giỏ vé: map { [ticketTypeId: string]: number }
  const [selectedTickets, setSelectedTickets] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Lắng nghe cập nhật tồn kho vé thời gian thực qua SignalR Hub
  const { isConnected } = useTicketRealtime({
    eventId: id,
    onStockUpdated: (update) => {
      // 1. Cập nhật ngay lập tức availableQuantity trong state của Event
      setEvent((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          tickets: prev.tickets.map((t) =>
            t.id.toLowerCase() === update.ticketTypeId.toLowerCase()
              ? { ...t, availableQuantity: update.availableQuantity }
              : t
          ),
        };
      });

      // 2. Nếu người dùng đang chọn số lượng lớn hơn số vé còn lại sau khi cập nhật, tự động điều chỉnh
      setSelectedTickets((prev) => {
        const currentSelected = prev[update.ticketTypeId] || 0;
        if (currentSelected > update.availableQuantity) {
          toast(`Hạng vé vừa được cập nhật. Số lượng còn lại: ${update.availableQuantity}`, {
            icon: '⚡',
          });
          return {
            ...prev,
            [update.ticketTypeId]: Math.max(0, update.availableQuantity),
          };
        }
        return prev;
      });
    },
  });

  // Tải thông tin sự kiện
  const fetchEventDetail = useCallback(async (isSilent = false) => {
    if (!id) return;
    if (!isSilent) setIsLoading(true);
    setError(null);

    try {
      const data = await eventApi.getEventById(id);
      setEvent(data);

      // Nếu đang làm mới sau lỗi tranh chấp vé, tự động điều chỉnh lại số lượng đã chọn
      setSelectedTickets((prev) => {
        const next = { ...prev };
        data.tickets.forEach((t) => {
          if (next[t.id] && next[t.id] > t.availableQuantity) {
            next[t.id] = Math.max(0, t.availableQuantity);
          }
        });
        return next;
      });
    } catch {
      setError('Không thể tìm thấy thông tin sự kiện hoặc sự kiện đã bị gỡ bỏ.');
    } finally {
      if (!isSilent) setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEventDetail();
  }, [fetchEventDetail]);

  // Xử lý thay đổi số lượng từng loại vé
  const handleQuantityChange = (ticketTypeId: string, newQuantity: number) => {
    setSelectedTickets((prev) => ({
      ...prev,
      [ticketTypeId]: newQuantity,
    }));
  };

  // Xử lý cuộn mượt xuống khu vực chọn vé khi bấm "Mua vé ngay" ở Hero Banner
  const scrollToTicketSelector = () => {
    const element = document.getElementById('ticket-selector-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Xử lý Đặt vé (Checkout)
  const handleCheckout = async () => {
    if (!id || !event) return;

    // 1. Kiểm tra xác thực người dùng
    if (!isAuthenticated) {
      toast('Vui lòng đăng nhập để tiến hành đặt vé sự kiện.', {
        icon: '🔒',
      });
      // Lưu vết trang hiện tại để tự động quay lại sau khi đăng nhập
      navigate('/login', { state: { from: location } });
      return;
    }

    // 2. Chuẩn bị payload danh sách vé
    const items = Object.entries(selectedTickets)
      .filter(([_, qty]) => qty > 0)
      .map(([ticketTypeId, quantity]) => ({
        ticketTypeId,
        quantity,
      }));

    if (items.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 vé để tiếp tục!');
      return;
    }

    // 3. Khóa nút bấm chống double-click
    setIsSubmitting(true);

    try {
      const order = await orderApi.createOrder({ items });
      toast.success('Đặt vé thành công! Bạn có 15 phút để hoàn tất đơn hàng.');
      // Chuyển hướng sang màn hình Chi tiết Đơn hàng
      navigate(`/orders/${order.orderId}`);
    } catch {
      // Khi gặp lỗi 400 (hết vé, tranh chấp pessimistic lock ở backend)
      // Axios interceptor đã tự động bắn toast message lỗi tiếng Việt từ Backend
      // Ta âm thầm fetch lại tồn kho vé mới nhất để cập nhật UI
      await fetchEventDetail(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: event?.title,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Đã sao chép liên kết sự kiện!');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
        <div className="h-4 w-32 bg-[#E4E4E7] rounded mb-6" />
        <div className="h-[360px] w-full bg-[#E4E4E7] rounded-2xl mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-8 w-3/4 bg-[#E4E4E7] rounded" />
            <div className="h-4 w-1/2 bg-[#E4E4E7] rounded" />
            <div className="h-48 w-full bg-[#E4E4E7] rounded mt-6" />
          </div>
          <div className="space-y-4">
            <div className="h-64 w-full bg-[#E4E4E7] rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#000000]">Không tìm thấy sự kiện</h1>
        <p className="text-sm text-[#71717A] mt-2 max-w-md mx-auto">
          {error || 'Sự kiện bạn đang tìm kiếm không tồn tại hoặc đã kết thúc.'}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Khám phá các sự kiện khác
          </Link>
        </div>
      </div>
    );
  }

  const now = new Date();
  const parsedStartTime = parseUtcDate(event.startTime);
  const parsedEndTime = parseUtcDate(event.endTime);
  const isHappeningNow = now >= parsedStartTime && now <= parsedEndTime;
  const isEnded = now > parsedEndTime;

  // Tính giá vé khởi điểm thấp nhất
  const minPrice =
    event.tickets && event.tickets.length > 0
      ? Math.min(...event.tickets.map((t) => t.price))
      : event.minPrice || 0;

  const totalAvailableTickets = event.tickets?.reduce((acc, t) => acc + t.availableQuantity, 0) ?? event.totalAvailableTickets;
  const totalTickets = event.tickets?.reduce((acc, t) => acc + t.totalQuantity, 0) ?? event.totalTickets;
  const saleStatusInfo = getEventSaleStatus({
    startTime: event.startTime,
    endTime: event.endTime,
    description: event.description,
    title: event.title,
    totalAvailableTickets,
    totalTickets,
  });

  return (
    <div className="min-h-screen bg-[#F7F7F7] pb-16">
      {/* 1. Header Navigation Bar */}
      <div className="bg-white border-b border-[#E4E4E7]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#71717A] hover:text-[#000000] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại danh sách sự kiện
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18181B] hover:text-[#2DC275] px-2.5 py-1.5 rounded-md hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Chia sẻ</span>
          </button>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* 2. Hero Banner Section chuẩn Ticketbox (Card Thông báo bên trái + Ảnh Poster bên phải) */}
        <div className="relative bg-[#1F222B] text-white rounded-2xl overflow-hidden border border-[#2E323D] shadow-md flex flex-col md:flex-row">
          {/* Card Thông báo chi tiết (Bên trái) */}
          <div className="relative z-10 w-full md:w-[420px] lg:w-[460px] shrink-0 p-6 sm:p-8 flex flex-col justify-between bg-[#1F222B] border-b md:border-b-0 md:border-r border-[#2E323D]">
            {/* Điểm khuyết Ticket Notch góc trên & dưới chuẩn vé điện tử */}
            <div className="hidden md:block absolute -top-3.5 -right-3.5 w-7 h-7 bg-[#F7F7F7] rounded-full z-20 pointer-events-none" />
            <div className="hidden md:block absolute -bottom-3.5 -right-3.5 w-7 h-7 bg-[#F7F7F7] rounded-full z-20 pointer-events-none" />

            <div className="space-y-4">
              {/* Badge trạng thái bán vé */}
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold backdrop-blur-xs shadow-xs ${saleStatusInfo.badgeClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${saleStatusInfo.dotClass}`} />
                  {saleStatusInfo.label}
                </span>
              </div>

              {/* Tên Sự kiện */}
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
                {event.title}
              </h1>

              {/* Ngày giờ diễn ra sự kiện */}
              <div className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#2DC275]">
                <Calendar className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {formatEventDate(event.startTime)}
                </span>
              </div>

              {/* Địa điểm tổ chức */}
              <div className="flex items-start gap-2.5 text-xs text-[#A1A1AA]">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#D4D4D8]" />
                <span className="leading-relaxed">{event.location}</span>
              </div>
            </div>

            {/* Phần Giá khởi điểm & Nút Mua vé */}
            <div className="mt-6 pt-4 border-t border-[#2E323D] space-y-3">
              <div
                onClick={scrollToTicketSelector}
                className="flex items-center justify-between cursor-pointer group select-none"
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-xs text-[#A1A1AA]">Giá từ</span>
                  <span className="text-lg font-extrabold text-[#2DC275]">
                    {formatCurrency(minPrice)}
                  </span>
                </div>
                <div className="flex items-center text-xs text-[#A1A1AA] group-hover:text-white transition-colors">
                  <span>Chọn hạng vé</span>
                  <ChevronRight className="w-4 h-4 ml-0.5 text-[#2DC275]" />
                </div>
              </div>

              <button
                type="button"
                onClick={scrollToTicketSelector}
                disabled={isEnded}
                className={`w-full py-3 px-4 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer ${
                  isEnded
                    ? 'bg-[#3F3F46] text-[#A1A1AA] cursor-not-allowed opacity-80'
                    : 'text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] active:scale-[0.99]'
                }`}
              >
                {isEnded ? 'Sự kiện đã kết thúc' : 'Mua vé ngay'}
              </button>
            </div>
          </div>

          {/* Ảnh Poster sự kiện (Bên phải) */}
          <div className="flex-1 relative bg-[#18181B] min-h-[260px] md:min-h-[380px] overflow-hidden">
            <img
              src={extractEventImage(event.description)}
              alt={event.title}
              className={`w-full h-full object-cover ${isEnded ? 'grayscale-[30%]' : ''}`}
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_EVENT_IMAGE;
              }}
            />
            {/* Lớp bóng đổ nhẹ giữa card và ảnh */}
            <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#1F222B]/60 via-transparent to-transparent pointer-events-none" />

            {/* Badge Trạng thái trên ảnh */}
            <div className="absolute top-4 right-4">
              {isEnded ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-[#3F3F46] text-[#E4E4E7] shadow-sm">
                  Đã kết thúc
                </span>
              ) : isHappeningNow ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-[#DC2626] text-white animate-pulse shadow-sm">
                  Đang diễn ra
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-[#2DC275] text-[#000000] shadow-sm">
                  <Sparkles className="w-3 h-3" /> Đang mở bán
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3. Main Grid Layout bên dưới Banner */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Cột trái (2/3): Giới thiệu sự kiện, Lịch trình, Cam kết */}
          <div className="lg:col-span-2 space-y-6">
            {/* Khối Giới thiệu Sự kiện */}
            <div className="bg-white rounded-lg border border-[#E4E4E7] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#000000]">Giới thiệu sự kiện</h2>
              <div className="text-sm text-[#18181B] leading-relaxed whitespace-pre-line space-y-3">
                {getCleanDescription(event.description) || 'Thông tin chi tiết về sự kiện đang được ban tổ chức cập nhật.'}
              </div>

              {/* Khối Cam kết vé chính hãng */}
              <div className="mt-6 pt-4 border-t border-[#F4F4F5] flex items-center gap-2.5 text-xs text-[#2DC275] font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#2DC275] shrink-0" />
                <span>Vé điện tử chính hãng 100% được bảo đảm bởi nền tảng FlashTicket</span>
              </div>
            </div>

            {/* Khối Thông tin tổ chức & Lịch trình */}
            <div className="bg-white rounded-lg border border-[#E4E4E7] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#000000]">Thời gian & Địa điểm chi tiết</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-3.5 rounded-lg bg-[#F7F7F7] border border-[#E4E4E7]">
                  <span className="text-xs font-bold uppercase text-[#71717A] block">
                    Bắt đầu
                  </span>
                  <p className="text-sm font-bold text-[#000000] mt-1">
                    {formatEventDate(event.startTime)}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F7F7F7] border border-[#E4E4E7]">
                  <span className="text-xs font-bold uppercase text-[#71717A] block">
                    Kết thúc
                  </span>
                  <p className="text-sm font-bold text-[#000000] mt-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#71717A]" />
                    {formatDateTime(event.endTime)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải (1/3): Bảng chọn vé & Sticky Checkout Bar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-[#E4E4E7] p-5 shadow-xs">
              {/* Real-time Indicator Badge */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F4F4F5]">
                <span className="text-xs font-semibold text-[#71717A]">Kho vé trực tiếp</span>
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
                    }`}
                  />
                  <span className={isConnected ? 'text-emerald-600 font-semibold' : 'text-gray-500'}>
                    {isConnected ? 'Cập nhật trực tiếp' : 'Đang kết nối kho vé...'}
                  </span>
                </div>
              </div>

              <TicketSelector
                tickets={event.tickets || []}
                selectedTickets={selectedTickets}
                onQuantityChange={handleQuantityChange}
                onCheckout={handleCheckout}
                isSubmitting={isSubmitting}
                maxPerOrder={10}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
