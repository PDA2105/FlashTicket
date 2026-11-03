import React, { useState } from 'react';
import { AlertTriangle, X, Loader2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { orderApi } from '../api/orderApi';
import type { OrderResponse } from '../types/order.types';

interface CancelOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  onSuccess: (updatedOrder: OrderResponse) => void;
}

const COMMON_REASONS = [
  'Thay đổi lịch trình bận việc đột xuất',
  'Đặt nhầm số lượng hoặc sai hạng vé',
  'Muốn đổi sang sự kiện khác',
  'Khó khăn khi thanh toán',
  'Lý do khác',
];

export const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  isOpen,
  onClose,
  orderId,
  onSuccess,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(COMMON_REASONS[0]);
  const [customNote, setCustomNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalReason =
      selectedReason === 'Lý do khác'
        ? customNote.trim() || 'Người dùng hủy đơn hàng vì lý do cá nhân'
        : selectedReason;

    setIsSubmitting(true);

    try {
      const response = await orderApi.cancelOrder(orderId, { reason: finalReason });
      toast.success('Đã hủy đơn hàng thành công và hoàn trả lại số lượng vé vào kho!');
      onSuccess(response);
      onClose();
    } catch {
      // Axios interceptor đã xử lý toast lỗi chi tiết từ backend
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Lớp nền mờ tối */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={!isSubmitting ? onClose : undefined}
      />

      {/* Nội dung Hộp thoại Modal */}
      <div className="relative bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-[#E4E4E7] z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Nút đóng góc phải */}
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Đóng hộp thoại"
          className="absolute top-4 right-4 text-[#71717A] hover:text-[#000000] p-1 rounded-md hover:bg-[#F4F4F5] transition-colors disabled:opacity-40 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tiêu đề & Cảnh báo */}
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#000000]">Xác nhận hủy đơn hàng</h3>
            <p className="text-xs text-[#71717A] mt-1 leading-relaxed">
              Thao tác này <span className="font-bold text-[#DC2626]">không thể hoàn tác</span>. Toàn bộ vé bạn đã giữ chỗ sẽ lập tức được hoàn trả về kho để phục vụ khách hàng khác.
            </p>
          </div>
        </div>

        {/* Form chọn lý do */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#18181B] mb-1.5 uppercase tracking-wider">
              Vui lòng chọn lý do hủy
            </label>
            <div className="space-y-2">
              {COMMON_REASONS.map((reason) => (
                <label
                  key={reason}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    selectedReason === reason
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] font-semibold'
                      : 'border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#18181B]'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancelReason"
                    value={reason}
                    checked={selectedReason === reason}
                    onChange={(e) => setSelectedReason(e.target.value)}
                    className="accent-[#DC2626]"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
          </div>

          {selectedReason === 'Lý do khác' && (
            <div>
              <label className="block text-xs font-semibold text-[#71717A] mb-1">
                Ghi chú thêm lý do
              </label>
              <textarea
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Nhập chi tiết lý do muốn hủy đơn hàng..."
                rows={3}
                className="w-full text-xs p-2.5 rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626] text-[#18181B] placeholder-[#A1A1AA]"
              />
            </div>
          )}

          {/* Cụm nút hành động */}
          <div className="pt-4 border-t border-[#F4F4F5] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="w-3.5 h-3.5 inline mr-1" />
              Giữ lại đơn hàng
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-bold text-white transition-all active:scale-[0.98] flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <span>Xác nhận Hủy đơn</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

