import React, { useState } from 'react';
import { X, Plus, Trash2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import type { CreateTicketTierInput } from '../types/admin.types';
import {
  embedEventMetadata,
  DEFAULT_EVENT_IMAGE,
  parseDatetimeLocalInput,
  datetimeLocalToUtcIso,
} from '../../../utils/formatters';
import { ImageUploadField } from './ImageUploadField';

interface AdminCreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminCreateEventModal: React.FC<AdminCreateEventModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('music');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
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

    const parsedStart = parseDatetimeLocalInput(startTime);
    const parsedEnd = parseDatetimeLocalInput(endTime);

    if (!parsedStart || !parsedEnd) {
      toast.error('Định dạng thời gian không hợp lệ!');
      return;
    }

    if (parsedStart >= parsedEnd) {
      toast.error('Thời gian bắt đầu phải diễn ra trước thời gian kết thúc!');
      return;
    }

    if (parsedStart <= new Date()) {
      toast.error('Thời gian bắt đầu sự kiện phải lớn hơn thời gian hiện tại!');
      return;
    }

    for (const t of tickets) {
      if (!t.ticketType.trim()) {
        toast.error('Tên hạng vé không được để trống!');
        return;
      }
      if (t.price < 0) {
        toast.error('Giá vé không được là số âm!');
        return;
      }
      if (t.totalQuantity <= 0) {
        toast.error('Số lượng vé phát hành phải lớn hơn 0!');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Nhúng hình ảnh và danh mục vào mô tả sự kiện qua metadata tags [CATEGORY:...] [IMAGE:...]
      const finalImage = imageUrl.trim() || DEFAULT_EVENT_IMAGE;
      const finalDescription = embedEventMetadata(finalImage, category, description);

      await adminApi.createEvent({
        title: title.trim(),
        description: finalDescription,
        location: location.trim(),
        startTime: datetimeLocalToUtcIso(startTime),
        endTime: datetimeLocalToUtcIso(endTime),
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

        {/* Header Modal không dùng icon trang trí */}
        <div className="pb-4 border-b border-[#E4E4E7]">
          <h2 className="text-xl font-extrabold text-[#000000]">Tạo Sự Kiện & Phát Hành Vé Mới</h2>
          <p className="text-xs text-[#71717A] mt-0.5">
            Cung cấp thông tin chương trình, danh mục, banner poster và thiết lập các hạng vé mở bán.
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

          {/* Mô tả chương trình */}
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
              Mô tả chi tiết sự kiện
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Giới thiệu nội dung chương trình, dàn nghệ sĩ tham gia, quy định check-in..."
              className="w-full text-sm p-3 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275]"
            />
          </div>

          {/* Thiết lập các Hạng vé mở bán */}
          <div className="pt-4 border-t border-[#E4E4E7]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#18181B]">
                  Danh Sách Hạng Vé Phát Hành
                </h3>
                <p className="text-[11px] text-[#71717A] mt-0.5">
                  Thiết lập từng hạng vé, mức giá và tổng số lượng phát hành ban đầu.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddTicketTier}
                className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-[#EAFBF2] text-[#2DC275] hover:bg-[#D3F7E5] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm hạng vé
              </button>
            </div>

            <div className="space-y-3">
              {tickets.map((ticket, index) => (
                <div
                  key={index}
                  className="p-3.5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] flex flex-col sm:flex-row items-start sm:items-center gap-3"
                >
                  <div className="flex-1 w-full sm:w-auto">
                    <span className="block text-[10px] uppercase font-bold text-[#71717A] mb-1">
                      Tên hạng vé
                    </span>
                    <input
                      type="text"
                      required
                      value={ticket.ticketType}
                      onChange={(e) => handleTicketChange(index, 'ticketType', e.target.value)}
                      placeholder="VD: VIP 1, GA Khán Đài"
                      className="w-full text-xs p-2 rounded-md border border-[#E4E4E7] bg-white focus:outline-hidden focus:border-[#2DC275]"
                    />
                  </div>

                  <div className="w-full sm:w-40">
                    <span className="block text-[10px] uppercase font-bold text-[#71717A] mb-1">
                      Giá vé (VNĐ)
                    </span>
                    <input
                      type="number"
                      required
                      min={0}
                      step={10000}
                      value={ticket.price}
                      onChange={(e) => handleTicketChange(index, 'price', e.target.value)}
                      className="w-full text-xs p-2 rounded-md border border-[#E4E4E7] bg-white focus:outline-hidden focus:border-[#2DC275]"
                    />
                  </div>

                  <div className="w-full sm:w-28">
                    <span className="block text-[10px] uppercase font-bold text-[#71717A] mb-1">
                      Số lượng
                    </span>
                    <input
                      type="number"
                      required
                      min={1}
                      value={ticket.totalQuantity}
                      onChange={(e) => handleTicketChange(index, 'totalQuantity', e.target.value)}
                      className="w-full text-xs p-2 rounded-md border border-[#E4E4E7] bg-white focus:outline-hidden focus:border-[#2DC275]"
                    />
                  </div>

                  <div className="sm:self-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleRemoveTicketTier(index)}
                      className="text-[#DC2626] hover:bg-[#FEE2E2] p-2 rounded-md transition-colors cursor-pointer"
                      title="Xóa hạng vé này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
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
                  Đang xử lý...
                </>
              ) : (
                'Tạo Sự Kiện Mới'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
