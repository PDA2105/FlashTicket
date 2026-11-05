import React, { useState } from 'react';
import { X, ShieldCheck, CheckCircle2, Loader2, Sparkles, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { resaleApi } from '../api/resaleApi';
import type { ResaleListing } from '../types/resale.types';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';

interface BuyResaleTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: ResaleListing | null;
  onSuccess: () => void;
}

export const BuyResaleTicketModal: React.FC<BuyResaleTicketModalProps> = ({
  isOpen,
  onClose,
  listing,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  if (!isOpen || !listing) return null;

  const handlePurchase = async () => {
    setIsSubmitting(true);
    try {
      const response = await resaleApi.purchaseListing(listing.id);
      toast.success(response.message || 'Mua vé thành công! Chiếc vé đã được chuyển thẳng vào Ví vé của bạn.');
      onSuccess();
      onClose();
      navigate('/my-tickets');
    } catch {
      // Axios interceptor đã bóc tách thông báo lỗi
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-[#E4E4E7] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#000000] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-[#2DC275]" />
            <h3 className="text-sm font-bold text-white">Xác nhận mua vé chuyển nhượng</h3>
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

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* FlashTicket Guarantee Banner */}
          <div className="p-3.5 bg-[#EAFBF2] border border-[#A7F3D0] rounded-xl flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#2DC275] shrink-0 mt-0.5" />
            <div className="text-xs text-[#18181B] leading-relaxed">
              <strong className="text-[#000000] block text-xs font-extrabold mb-0.5">
                FlashTicket Resale Guarantee 100%
              </strong>
              Vé chính chủ được bảo chứng bởi sàn. Ngay khi giao dịch hoàn tất, hệ thống sẽ <strong>hủy mã QR của người bán</strong> và <strong>tự động sinh mã QR mới</strong> độc quyền gửi vào Ví vé của bạn.
            </div>
          </div>

          {/* Ticket Information Card */}
          <div className="p-4 bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl space-y-2.5 text-xs">
            <div>
              <span className="text-[10px] text-[#71717A] uppercase font-bold tracking-wider block">
                Sự kiện
              </span>
              <h4 className="font-extrabold text-sm text-[#000000] line-clamp-1">
                {listing.eventTitle}
              </h4>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E4E4E7]">
              <div>
                <span className="text-[10px] text-[#71717A] block">Thời gian diễn ra</span>
                <strong className="text-[#18181B] font-semibold text-xs">
                  {formatDateTime(listing.eventStartTime)}
                </strong>
              </div>
              <div>
                <span className="text-[10px] text-[#71717A] block">Hạng vé</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#2DC275]">
                  <Sparkles className="w-3 h-3" /> {listing.ticketTypeName}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E4E4E7]">
              <div>
                <span className="text-[10px] text-[#71717A] block">Người bán lại</span>
                <strong className="text-[#18181B] font-medium text-xs">{listing.sellerName}</strong>
              </div>
              <div>
                <span className="text-[10px] text-[#71717A] block">Địa điểm</span>
                <span className="text-[#18181B] line-clamp-1">{listing.eventLocation}</span>
              </div>
            </div>

            {listing.note && (
              <div className="pt-2 border-t border-[#E4E4E7] text-[11px] text-[#71717A] italic">
                Lời nhắn: &ldquo;{listing.note}&rdquo;
              </div>
            )}
          </div>

          {/* Pricing Details */}
          <div className="p-4 bg-white border border-[#E4E4E7] rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between text-[#71717A]">
              <span>Giá vé gốc của sự kiện:</span>
              <span className="line-through">{formatCurrency(listing.originalPrice)}</span>
            </div>

            {listing.discountPercent > 0 && (
              <div className="flex items-center justify-between text-[#2DC275] font-semibold">
                <span>Ưu đãi tiết kiệm ({listing.discountPercent}%):</span>
                <span>-{formatCurrency(listing.discountAmount)}</span>
              </div>
            )}

            <div className="pt-2 border-t border-[#E4E4E7] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#71717A] uppercase font-bold block">
                  Tổng thanh toán
                </span>
                <span className="text-xl font-extrabold text-[#000000]">
                  {formatCurrency(listing.resalePrice)}
                </span>
              </div>
              <span className="text-[10px] text-[#71717A] text-right">
                Miễn phí phí giao dịch sàn
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#FAFAFA] border-t border-[#E4E4E7] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-[#71717A] hover:text-[#000000] transition-colors cursor-pointer"
          >
            Hủy bỏ
          </button>

          <button
            type="button"
            onClick={handlePurchase}
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.98]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang xử lý sang tên vé...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Xác nhận mua vé ngay</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
