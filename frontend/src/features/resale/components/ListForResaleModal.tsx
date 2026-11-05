import React, { useState } from 'react';
import { X, Tag, AlertTriangle, Loader2, ShieldCheck, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { resaleApi } from '../api/resaleApi';
import type { TicketItemResponse } from '../../tickets/types/ticket.types';
import { formatCurrency } from '../../../utils/formatters';

interface ListForResaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketItemResponse | null;
  onSuccess: () => void;
}

export const ListForResaleModal: React.FC<ListForResaleModalProps> = ({
  isOpen,
  onClose,
  ticket,
  onSuccess,
}) => {
  const [resalePrice, setResalePrice] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !ticket) return null;

  const originalPrice = ticket.price || 0;
  const maxAllowedPrice = Math.round(originalPrice * 1.2);

  const priceNum = typeof resalePrice === 'number' ? resalePrice : 0;
  const isDiscount = originalPrice > priceNum && priceNum > 0;
  const discountPercent =
    isDiscount && originalPrice > 0
      ? Math.round(((originalPrice - priceNum) / originalPrice) * 100)
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!priceNum || priceNum <= 0) {
      toast.error('Vui lòng nhập giá bán lại lớn hơn 0 ₫.');
      return;
    }

    if (priceNum > maxAllowedPrice) {
      toast.error(`Để chống phe vé, giá bán lại tối đa là ${formatCurrency(maxAllowedPrice)} (120% giá gốc).`);
      return;
    }

    setIsSubmitting(true);
    try {
      await resaleApi.createListing({
        ticketItemId: ticket.id,
        resalePrice: priceNum,
        note: note.trim() || undefined,
      });

      toast.success('Đăng bán lại vé lên sàn Resale thành công! Vé đang được mở bán cho cộng đồng.');
      onSuccess();
      onClose();
    } catch {
      // Axios interceptor đã xử lý toast lỗi chi tiết
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-[#E4E4E7] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#000000] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#2DC275]" />
            <h3 className="text-sm font-bold text-white">Đăng bán lại vé trên sàn Resale</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 text-[#A1A1AA] hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Ticket Information Summary */}
          <div className="p-3.5 bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl text-xs space-y-1">
            <span className="text-[10px] text-[#71717A] uppercase font-bold tracking-wider block">
              Thông tin vé niêm yết
            </span>
            <h4 className="font-extrabold text-sm text-[#000000] line-clamp-1">
              {ticket.eventTitle || 'Sự kiện âm nhạc'}
            </h4>
            <div className="flex items-center justify-between text-[#71717A] pt-1 border-t border-[#F4F4F5]">
              <span>Hạng vé: <strong className="text-[#18181B]">{ticket.ticketTypeName}</strong></span>
              <span>Giá gốc: <strong className="text-[#000000]">{formatCurrency(originalPrice)}</strong></span>
            </div>
          </div>

          {/* Quy định chống phe vé */}
          <div className="p-3 bg-[#EAFBF2] border border-[#A7F3D0] rounded-xl flex items-start gap-2.5 text-[11px] text-[#18181B]">
            <ShieldCheck className="w-4 h-4 text-[#2DC275] shrink-0 mt-0.5" />
            <div>
              <strong>Chính sách Resale an toàn:</strong> Giá bán lại tối đa là{' '}
              <strong className="text-[#2DC275]">{formatCurrency(maxAllowedPrice)}</strong> (tối đa 120% giá gốc). Vé sẽ tự động sang tên và cấp mã QR mới cho người mua khi giao dịch hoàn tất.
            </div>
          </div>

          {/* Resale Price Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#18181B] flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-[#2DC275]" />
                Giá mong muốn bán lại (VNĐ):
              </label>
              {isDiscount && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 bg-[#FEF3C7] text-[#D97706] rounded-full border border-[#FDE68A]">
                  Tiết kiệm {discountPercent}% so với giá gốc
                </span>
              )}
            </div>

            <input
              type="number"
              required
              min={1000}
              max={maxAllowedPrice}
              step="any"
              placeholder={`Nhập giá bán (VD: ${Math.round(originalPrice * 0.9)})`}
              value={resalePrice}
              onChange={(e) => setResalePrice(e.target.value ? Number(e.target.value) : '')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-xs text-[#18181B] placeholder-[#A1A1AA] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275] transition-all font-mono font-bold"
            />
            <p className="text-[10px] text-[#71717A]">
              * Mức giá đề xuất: Bạn có thể để giá thấp hơn giá gốc để bán nhanh hơn.
            </p>
          </div>

          {/* Note Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#18181B]">
              Ghi chú cho người mua (Không bắt buộc):
            </label>
            <textarea
              rows={2}
              placeholder="VD: Do bận lịch công tác đột xuất nên pass lại vé giá yêu thương cho bạn nào cần..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E4E4E7] text-xs text-[#18181B] placeholder-[#A1A1AA] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275] transition-all"
            />
          </div>

          {/* Warning */}
          <div className="p-2.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-lg flex items-start gap-2 text-[10px] text-[#92400E]">
            <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
            <span>
              Trong thời gian niêm yết, mã QR của vé sẽ tạm khóa để đảm bảo an toàn cho người mua. Bạn có thể hủy niêm yết bất cứ lúc nào nếu đổi ý.
            </span>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[#71717A] hover:text-[#000000] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang đăng bán...</span>
                </>
              ) : (
                <>
                  <Tag className="w-3.5 h-3.5" />
                  <span>Xác nhận đăng bán lại</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

