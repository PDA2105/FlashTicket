import React, { useState } from 'react';
import { X, Plus, Trash2, Calendar, MapPin, Ticket, Loader2, Image as ImageIcon, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import type { CreateTicketTierInput } from '../types/admin.types';
import { embedEventImage, DEFAULT_EVENT_IMAGE } from '../../../utils/formatters';

interface AdminCreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

// Bộ sưu tập ảnh mẫu chất lượng cao phân loại theo chủ đề sự kiện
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

export const AdminCreateEventModal: React.FC<AdminCreateEventModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(DEFAULT_EVENT_IMAGE);
  const [location, setLocation] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [tickets, setTickets] = useState<CreateTicketTierInput[]>([
    { ticketType: 'Vé VIP', price: 1500000, totalQuantity: 100 },
    { ticketType: 'Vé Tiêu Chuẩn', price: 600000, totalQuantity: 400 },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAddTicketTier = () => {
    setTickets([
      ...tickets,
      { ticketType: `Hạng vé ${tickets.length + 1}`, price: 500000, totalQuantity: 100 },
    ]);
  };

  const handleRemoveTicketTier = (index: number) => {
    if (tickets.length <= 1) {
      toast.error('Sự kiện phải có ít nhất một hạng vé!');
      return;
    }
    setTickets(tickets.filter((_, idx) => idx !== index));
  };

  const handleTicketChange = (index: number, field: keyof CreateTicketTierInput, value: string | number) => {
    const updated = [...tickets];
    updated[index] = {
      ...updated[index],
      [field]: field === 'price' || field === 'totalQuantity' ? Number(value) : value,
    };
    setTickets(updated);
  };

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

    if (new Date(startTime) <= new Date()) {
      toast.error('Thời gian bắt đầu sự kiện phải lớn hơn thời gian hiện tại!');
      return;
    }

    for (const t of tickets) {
      if (!t.ticketType.trim()) {
        toast.error('Tên hạng vé không được để trống!');
        return;
      }
      if (t.price <= 0 || t.totalQuantity <= 0) {
        toast.error('Giá vé và số lượng vé phải lớn hơn 0!');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Đóng gói URL ảnh vào đầu mô tả sự kiện qua tiện ích embedEventImage
      const finalDescription = embedEventImage(imageUrl.trim(), description.trim());

      await adminApi.createEvent({
        title: title.trim(),
        description: finalDescription,
        location: location.trim(),
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        tickets,
      });

      toast.success('Đã tạo sự kiện và mở bán các hạng vé thành công!');
      onSuccess();
      onClose();
    } catch {
      // Axios interceptor đã bắt và hiển thị toast lỗi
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
            <h2 className="text-xl font-extrabold text-[#000000]">Tạo Sự Kiện & Phát Hành Vé Mới</h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Cung cấp thông tin chương trình, banner poster và thiết lập các hạng vé mở bán.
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

            {/* Quick Preset Buttons */}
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
              placeholder="Nội dung tóm tắt, dàn nghệ sĩ biểu diễn, quy định trang phục hoặc check-in..."
              className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
            />
          </div>

          {/* Thiết lập các Hạng vé */}
          <div className="pt-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#F4F4F5] mb-3">
              <label className="text-xs font-bold text-[#000000] uppercase tracking-wider flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-[#2DC275]" />
                Cấu hình các hạng vé mở bán
              </label>
              <button
                type="button"
                onClick={handleAddTicketTier}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2DC275] hover:text-[#26AD67] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm hạng vé
              </button>
            </div>

            <div className="space-y-3">
              {tickets.map((t, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] flex flex-col sm:flex-row items-center gap-3"
                >
                  <div className="flex-1 w-full sm:w-auto">
                    <span className="text-[10px] font-bold text-[#71717A] uppercase block mb-1">
                      Tên hạng vé
                    </span>
                    <input
                      type="text"
                      required
                      value={t.ticketType}
                      onChange={(e) => handleTicketChange(idx, 'ticketType', e.target.value)}
                      placeholder="VD: VIP 1"
                      className="w-full text-xs font-bold p-2 bg-white rounded-md border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
                    />
                  </div>

                  <div className="w-full sm:w-36">
                    <span className="text-[10px] font-bold text-[#71717A] uppercase block mb-1">
                      Đơn giá (VND)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      required
                      value={t.price}
                      onChange={(e) => handleTicketChange(idx, 'price', e.target.value)}
                      className="w-full text-xs font-bold p-2 bg-white rounded-md border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
                    />
                  </div>

                  <div className="w-full sm:w-28">
                    <span className="text-[10px] font-bold text-[#71717A] uppercase block mb-1">
                      Số lượng vé
                    </span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={t.totalQuantity}
                      onChange={(e) => handleTicketChange(idx, 'totalQuantity', e.target.value)}
                      className="w-full text-xs font-bold p-2 bg-white rounded-md border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
                    />
                  </div>

                  {tickets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTicketTier(idx)}
                      title="Xóa hạng vé này"
                      className="p-2 text-[#71717A] hover:text-[#DC2626] rounded-md hover:bg-white transition-colors cursor-pointer self-end sm:self-center mt-3 sm:mt-4"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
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
                  <span>Đang lưu sự kiện...</span>
                </>
              ) : (
                <span>Tạo & Phát hành Sự kiện</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
