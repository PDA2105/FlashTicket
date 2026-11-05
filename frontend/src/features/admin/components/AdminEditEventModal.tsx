import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  MapPin,
  Loader2,
  Image as ImageIcon,
  Sparkles,
  Ticket,
  Lock,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { eventApi } from '../../events/api/eventApi';
import type { EventSummaryDto } from '../../events/types/event.types';
import {
  extractEventImage,
  getCleanDescription,
  embedEventImage,
  DEFAULT_EVENT_IMAGE,
  formatCurrency,
} from '../../../utils/formatters';

interface AdminEditEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  event: EventSummaryDto | null;
}

interface EditableTicketTier {
  id: string;
  ticketType: string;
  price: number;
  totalQuantity: number;
  availableQuantity: number;
}

const PRESET_EVENT_IMAGES = [
  {
    label: 'Live Concert',
    url: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'EDM Festival',
    url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Sân Khấu Kịch',
    url: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Thể Thao & Esports',
    url: 'https://images.unsplash.com/photo-1511193311914-0346f16efe90?auto=format&fit=crop&w=1200&q=85',
  },
  {
    label: 'Hội Thảo & Tech',
    url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=85',
  },
];

const toDatetimeLocal = (isoString?: string): string => {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
};

export const AdminEditEventModal: React.FC<AdminEditEventModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  event,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [location, setLocation] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [tickets, setTickets] = useState<EditableTicketTier[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && event) {
      setTitle(event.title || '');
      setDescription(getCleanDescription(event.description));
      setImageUrl(extractEventImage(event.description));
      setLocation(event.location || '');
      setStartTime(toDatetimeLocal(event.startTime));
      setEndTime(toDatetimeLocal(event.endTime));

      // Tải danh sách các hạng vé hiện có của sự kiện
      setIsLoadingTickets(true);
      eventApi
        .getEventById(event.id)
        .then((detail) => {
          setTickets(
            detail.tickets.map((t) => ({
              id: t.id,
              ticketType: t.ticketType,
              price: t.price,
              totalQuantity: t.totalQuantity,
              availableQuantity: t.availableQuantity,
            }))
          );
        })
        .catch(() => {
          setTickets([]);
        })
        .finally(() => {
          setIsLoadingTickets(false);
        });
    }
  }, [isOpen, event]);

  if (!isOpen || !event) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !location.trim() || !startTime || !endTime) {
      toast.error('Vui lòng điền đầy đủ các thông tin bắt buộc!');
      return;
    }

    if (new Date(startTime) >= new Date(endTime)) {
      toast.error('Thời gian bắt đầu phải diễn ra trước thời gian kết thúc!');
      return;
    }

    setIsSubmitting(true);

    try {
      const finalDescription = embedEventImage(imageUrl.trim(), description.trim());

      await adminApi.updateEvent(event.id, {
        title: title.trim(),
        description: finalDescription,
        location: location.trim(),
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      });

      toast.success('Đã cập nhật thông tin sự kiện thành công!');
      onSuccess();
      onClose();
    } catch {
      // Axios interceptor đã xử lý
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={!isSubmitting ? onClose : undefined}
      />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#E4E4E7] z-10 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Đóng"
          className="absolute top-5 right-5 text-[#71717A] hover:text-[#000000] p-1 rounded-md hover:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E4E4E7]">
          <div className="w-10 h-10 rounded-lg bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#000000]">Chỉnh Sửa Sự Kiện</h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Cập nhật tên chương trình, thời gian, địa điểm, poster và giá vé theo quy định.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Tên Sự kiện */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
              Tên Sự kiện <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Live Concert 'Sky Tour 2026' - Sơn Tùng M-TP"
              className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275]"
            />
          </div>

          {/* Ảnh Poster Sự kiện */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#2DC275]" />
                Hình ảnh Poster / Banner Sự Kiện
              </span>
              <span className="text-[10px] text-[#71717A] font-normal">Tỉ lệ 16:9 sắc nét</span>
            </label>

            {/* URL Input */}
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Dán link ảnh online (https://...)"
              className="w-full text-xs p-2.5 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
            />

            {/* Quick Presets */}
            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-[#71717A] font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#2DC275]" /> Chọn ảnh mẫu nhanh:
              </span>
              {PRESET_EVENT_IMAGES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`text-[10px] px-2 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                    imageUrl === preset.url
                      ? 'bg-[#EAFBF2] border-[#2DC275] text-[#2DC275] font-bold'
                      : 'bg-[#F4F4F5] border-transparent text-[#71717A] hover:text-[#000000]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Live Preview */}
            {imageUrl && (
              <div className="mt-2.5 relative aspect-[16/9] w-full max-h-40 rounded-lg overflow-hidden border border-[#E4E4E7] bg-[#18181B]">
                <img
                  src={imageUrl}
                  alt="Xem trước banner"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_EVENT_IMAGE;
                  }}
                />
                <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold">
                  Xem trước Banner
                </div>
              </div>
            )}
          </div>

          {/* Địa điểm tổ chức */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#2DC275]" />
              Địa điểm tổ chức <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="VD: Sân vận động Quốc gia Mỹ Đình, Hà Nội"
              className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275]"
            />
          </div>

          {/* Ngày bắt đầu & Kết thúc */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
                Thời gian bắt đầu <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full text-sm p-2.5 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
                Thời gian kết thúc <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full text-sm p-2.5 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
              />
            </div>
          </div>

          {/* Mô tả chi tiết */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
              Mô tả chi tiết chương trình
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nội dung tóm tắt, nghệ sĩ tham gia..."
              className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
            />
          </div>

          {/* Khu vực Các Hạng Vé (Đơn giá cố định không thể thay đổi) */}
          <div className="pt-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5] mb-2.5">
              <label className="text-xs font-bold text-[#000000] uppercase tracking-wider flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-[#2DC275]" />
                Các hạng vé & Đơn giá
              </label>
              <span className="text-[11px] font-bold text-[#71717A] flex items-center gap-1 bg-[#F4F4F5] px-2 py-0.5 rounded-full border border-[#E4E4E7]">
                <Lock className="w-3 h-3 text-[#71717A]" /> Đơn giá cố định
              </span>
            </div>

            {/* Thông báo quy định đơn giá cố định */}
            <div className="p-3 bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl text-xs text-[#71717A] flex items-start gap-2.5 mb-3">
              <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-[#18181B]">Không được phép thay đổi đơn giá vé:</span>{' '}
                Theo quy định, đơn giá vé được cố định sau khi sự kiện đã tạo và mở bán nhằm đảm bảo tính minh bạch và bảo vệ quyền lợi công bằng cho những khách hàng đã mua vé trước đó.
              </div>
            </div>

            {/* Danh sách các hạng vé */}
            {isLoadingTickets ? (
              <div className="py-6 text-center text-xs text-[#71717A] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#2DC275]" />
                <span>Đang tải thông tin các hạng vé...</span>
              </div>
            ) : tickets.length === 0 ? (
              <div className="p-3 rounded-lg bg-[#FAFAFA] text-xs text-[#71717A] text-center border border-[#E4E4E7]">
                Chưa có hạng vé nào được tìm thấy.
              </div>
            ) : (
              <div className="space-y-2.5">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#000000] block">{t.ticketType}</span>
                      <span className="text-[10px] text-[#71717A]">
                        Tồn kho: {t.availableQuantity} / {t.totalQuantity} vé
                      </span>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-extrabold text-[#000000] flex items-center gap-1.5 justify-end">
                        <Lock className="w-3.5 h-3.5 text-[#A1A1AA]" />
                        <span>{formatCurrency(t.price)}</span>
                      </div>
                      <span className="text-[10px] text-[#71717A] font-medium">Đơn giá niêm yết</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Submit */}
          <div className="pt-5 border-t border-[#E4E4E7] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-bold text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-lg font-bold text-xs text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] active:scale-[0.98] transition-all flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#000000]" />
                  <span>Đang cập nhật...</span>
                </>
              ) : (
                <span>Lưu Thay Đổi</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
