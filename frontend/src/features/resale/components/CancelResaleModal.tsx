import React from 'react';
import { X, AlertTriangle, Loader2, Ban, LockOpen, ArrowLeft } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';

interface CancelResaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isLoading?: boolean;
  eventTitle?: string;
  ticketTypeName?: string;
  resalePrice?: number;
}

export const CancelResaleModal: React.FC<CancelResaleModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  eventTitle,
  ticketTypeName,
  resalePrice,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-white rounded-2xl border border-[#E4E4E7] shadow-2xl overflow-hidden scale-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#F4F4F5]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#FCA5A5] flex items-center justify-center shrink-0">
              <Ban className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#000000]">
                Xác nhận hủy đăng bán lại
              </h2>
              <p className="text-xs text-[#71717A]">
                Gỡ vé khỏi sàn giao dịch Resale
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 text-[#71717A] hover:text-[#000000] hover:bg-[#F4F4F5] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Ticket Information preview (if available) */}
          {(eventTitle || ticketTypeName || resalePrice) && (
            <div className="p-3.5 bg-[#FAFAFA] rounded-xl border border-[#E4E4E7] space-y-2 text-xs">
              {eventTitle && (
                <div>
                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">Sự kiện</span>
                  <strong className="text-[#18181B] font-extrabold line-clamp-1">{eventTitle}</strong>
                </div>
              )}
              <div className="flex items-center justify-between pt-1 border-t border-[#F4F4F5]">
                {ticketTypeName && (
                  <div>
                    <span className="text-[10px] text-[#71717A] uppercase font-bold block">Hạng vé</span>
                    <span className="font-bold text-[#2DC275]">{ticketTypeName}</span>
                  </div>
                )}
                {resalePrice !== undefined && resalePrice > 0 && (
                  <div className="text-right">
                    <span className="text-[10px] text-[#71717A] uppercase font-bold block">Giá đang rao bán</span>
                    <strong className="font-extrabold text-[#000000]">{formatCurrency(resalePrice)}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Warning box */}
          <div className="p-3.5 bg-[#FFFBEB] rounded-xl border border-[#FDE68A] flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-xs text-[#92400E] space-y-1">
              <p className="font-bold">Hành động này sẽ thực hiện:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-xs text-[#B45309]">
                <li>Gỡ vé khỏi sàn mua bán công khai ngay lập tức.</li>
                <li>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                    <LockOpen className="w-3.5 h-3.5" /> Mở khóa lại mã QR vé
                  </span>{' '}
                  để bạn vào cổng hoặc đổi vé cứng.
                </li>
              </ul>
            </div>
          </div>

          <p className="text-xs text-[#71717A] text-center">
            Bạn có chắc chắn muốn rút vé này về ví cá nhân không?
          </p>
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-[#F4F4F5] bg-[#FAFAFA] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-xs font-bold text-[#18181B] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Giữ lại vé bán</span>
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-extrabold text-white transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý hủy...</span>
              </>
            ) : (
              <>
                <Ban className="w-4 h-4" />
                <span>Đồng ý hủy bán</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

