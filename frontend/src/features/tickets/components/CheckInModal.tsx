import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle, Loader2, Copy, Check, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { ticketApi } from '../api/ticketApi';
import type { TicketItemResponse } from '../types/ticket.types';
import { useAuthStore } from '../../auth/stores/authStore';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketItemResponse | null;
  onSuccess: (updatedTicket: TicketItemResponse) => void;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({
  isOpen,
  onClose,
  ticket,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const role = useAuthStore((state) => state.role);
  const canPerformCheckIn = role === 'Admin' || role === 'Staff';

  if (!isOpen || !ticket) return null;

  // URL sinh ảnh QR Code kích thước lớn, độ phân giải cao để máy quét dễ đọc từ xa
  const qrLargeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(
    ticket.qrCodeToken
  )}&margin=6`;

  const handleCopyToken = () => {
    navigator.clipboard.writeText(ticket.qrCodeToken);
    setCopiedToken(true);
    toast.success('Đã sao chép mã bảo mật vé!');
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleCheckIn = async () => {
    setIsSubmitting(true);
    try {
      const response = await ticketApi.checkInTicket({ qrCodeToken: ticket.qrCodeToken });
      toast.success(response.message || 'Xác thực mã QR thành công! Vé đã được đánh dấu sử dụng.');
      if (response.ticket) {
        onSuccess(response.ticket);
      } else {
        onSuccess({ ...ticket, isUsed: true });
      }
      onClose();
    } catch {
      // Axios interceptor đã bóc tách thông báo lỗi
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-[#E4E4E7] overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#000000] text-white flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-white">Mã QR Vé điện tử</h3>
            <p className="text-[11px] text-[#A1A1AA]">
              Xuất trình mã này tại quầy để đổi vé cứng hoặc check-in vào cửa
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 text-[#A1A1AA] hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-center">
          {/* Thông tin sự kiện tóm tắt */}
          <div>
            <h4 className="font-extrabold text-base text-[#000000] line-clamp-1">
              {ticket.eventTitle || 'Sự kiện âm nhạc FlashTicket'}
            </h4>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
                {ticket.ticketTypeName || 'Hạng vé sự kiện'}
              </span>
              <span className="text-xs text-[#71717A]">
                Chủ vé: <strong className="text-[#18181B]">{ticket.ownerName}</strong>
              </span>
            </div>
          </div>

          {/* MÃ QR CODE KÍCH THƯỚC LỚN - DỄ QUÉT */}
          <div className="flex flex-col items-center py-1">
            <div className="p-4 bg-white border-2 border-[#2DC275] rounded-2xl shadow-md inline-block relative group">
              <img
                src={qrLargeImageUrl}
                alt="Large Ticket QR Code"
                className="w-64 h-64 sm:w-72 sm:h-72 object-contain mx-auto rounded-lg"
                loading="eager"
              />

              {ticket.isUsed && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl backdrop-blur-2xs">
                  <span className="text-white font-extrabold text-xs uppercase tracking-wider px-3 py-1.5 bg-red-600 rounded-md shadow-md">
                    Vé đã sử dụng / Đã đổi vé cứng
                  </span>
                </div>
              )}
            </div>

            {/* Token Code Display with 1-click Copy */}
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-[#71717A]">
              <span className="text-[11px] font-medium">Mã Token:</span>
              <span className="font-mono text-xs font-extrabold text-[#18181B] bg-[#F4F4F5] px-2.5 py-1 rounded-md border border-[#E4E4E7]">
                {ticket.qrCodeToken}
              </span>
              <button
                type="button"
                onClick={handleCopyToken}
                className="p-1.5 text-[#71717A] hover:text-[#000000] hover:bg-[#E4E4E7] rounded-md transition-colors cursor-pointer"
                title="Sao chép Token vé"
              >
                {copiedToken ? (
                  <Check className="w-3.5 h-3.5 text-[#2DC275]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Status Alert */}
          <div className="p-2.5 rounded-xl text-xs flex items-center justify-center gap-2">
            {ticket.isUsed ? (
              <span className="font-bold text-[#DC2626] flex items-center gap-1.5 bg-[#FEE2E2] px-3 py-1 rounded-full border border-[#FCA5A5]">
                <AlertCircle className="w-3.5 h-3.5" /> Vé này đã được check-in hoặc đổi vé cứng trước đó
              </span>
            ) : (
              <span className="font-bold text-[#2DC275] flex items-center gap-1.5 bg-[#EAFBF2] px-3 py-1 rounded-full border border-[#A7F3D0]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Mã QR hợp lệ - Sẵn sàng để quét tại cổng
              </span>
            )}
          </div>

          {canPerformCheckIn ? (
            <p className="text-[11px] text-[#71717A] italic leading-relaxed flex items-center gap-1.5 justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2DC275]" />
              <span>Chế độ nhân viên soát vé (Staff/Admin): Quét mã QR hoặc nhấn nút xác nhận đổi vé dưới đây.</span>
            </p>
          ) : (
            <p className="text-[11px] text-[#71717A] italic leading-relaxed">
              * Vui lòng xuất trình mã QR này tại quầy để nhân viên soát vé quét xác thực vào cửa sự kiện.
            </p>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-[#FAFAFA] border-t border-[#E4E4E7] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-[#71717A] hover:text-[#000000] transition-colors cursor-pointer"
          >
            Đóng lại
          </button>

          {canPerformCheckIn && (
            <button
              type="button"
              onClick={handleCheckIn}
              disabled={isSubmitting || ticket.isUsed}
              className="px-5 py-2.5 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Xác nhận đổi vé cứng</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
