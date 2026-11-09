import React, { useState, useEffect } from 'react';
import {
  X,
  Loader2,
  Lock,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { eventApi } from '../../events/api/eventApi';
import type { EventSummaryDto } from '../../events/types/event.types';
import {
  extractEventImage,
  extractEventCategory,
  getCleanDescription,
  embedEventMetadata,
  formatCurrency,
} from '../../../utils/formatters';
import { ImageUploadField } from './ImageUploadField';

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
  const [category, setCategory] = useState('music');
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
      setCategory(extractEventCategory(event.description));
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
      const finalDescription = embedEventMetadata(imageUrl.trim(), category, description.trim());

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

        {/* Header Modal không dùng icon trang trí */}
        <div className="pb-4 border-b border-[#E4E4E7]">
          <h2 className="text-xl font-extrabold text-[#000000]">Chỉnh Sửa Sự Kiện</h2>
          <p className="text-xs text-[#71717A] mt-0.5">
            Cập nhật tên chương trình, danh mục, thời gian, địa điểm, poster và giá vé theo quy định.
          </p>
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

          {/* Danh mục Sự kiện */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
              Danh mục sự kiện <span className="text-[#DC2626]">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] bg-white focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275] cursor-pointer"
            >
              <option value="music">Âm nhạc</option>
              <option value="sports">Thể thao</option>
              <option value="theater">Sân khấu và nghệ thuật</option>
              <option value="workshop">Hội thảo và workshop</option>
            </select>
          </div>

          {/* Ảnh Poster Sự kiện (Upload trực tiếp từ máy tính) */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span>Hình ảnh Poster / Banner Sự Kiện</span>
              <span className="text-[10px] text-[#2DC275] font-semibold">Mọi kích thước & tỉ lệ ảnh</span>
            </label>

            <ImageUploadField
              value={imageUrl}
              onChange={setImageUrl}
              disabled={isSubmitting}
            />
          </div>

          {/* Địa điểm tổ chức */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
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

          {/* Thời gian bắt đầu và kết thúc */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
                Thời gian Bắt đầu <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
                Thời gian Kết thúc <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275]"
              />
            </div>
          </div>

          {/* Mô tả chi tiết */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
              Mô tả chi tiết sự kiện
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Giới thiệu nội dung chương trình, dàn nghệ sĩ tham gia..."
              className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275]"
            />
          </div>

          {/* Danh Sách Hạng Vé Đang Mở Bán (Chế độ xem & cảnh báo khóa giá vé) */}
          <div className="pt-4 border-t border-[#E4E4E7]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#18181B]">
                  Danh Sách Hạng Vé Đang Mở Bán
                </h3>
                <p className="text-[11px] text-[#71717A] mt-0.5">
                  Các hạng vé đã phát hành. Đơn giá vé bị khóa cố định theo quy chuẩn kiến trúc.
                </p>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FEF3C7] text-[#92400E] text-[11px] font-semibold border border-[#FDE68A]">
                <Lock className="w-3.5 h-3.5" />
                <span>Giá vé được bảo vệ</span>
              </div>
            </div>

            {isLoadingTickets ? (
              <div className="p-4 text-center text-xs text-[#71717A]">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#2DC275] mb-1" />
                Đang tải danh sách vé...
              </div>
            ) : tickets.length === 0 ? (
              <div className="p-4 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-center text-xs text-[#71717A]">
                Sự kiện này chưa có dữ liệu hạng vé.
              </div>
            ) : (
              <div className="space-y-2.5">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#18181B] block">{t.ticketType}</span>
                      <span className="text-[11px] text-[#71717A]">
                        Còn lại: <b>{t.availableQuantity}</b> / {t.totalQuantity} vé
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="font-extrabold text-[#2DC275] block">
                        {formatCurrency(t.price)}
                      </span>
                      <span className="text-[10px] text-[#A1A1AA] flex items-center gap-1 justify-end">
                        <Lock className="w-2.5 h-2.5" /> Khóa giá
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3 flex items-start gap-2 p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#3B82F6]" />
              <p className="leading-relaxed">
                Để bảo vệ quyền lợi người mua vé trước đó, hệ thống không cho phép sửa đổi đơn giá vé đã công bố.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-bold text-[#71717A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#2DC275] text-[#000000] text-xs font-bold hover:bg-[#26AD67] transition-all cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                'Lưu Thay Đổi'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
