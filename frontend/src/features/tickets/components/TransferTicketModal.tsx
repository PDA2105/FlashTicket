import React, { useState } from 'react';
import { X, Send, AlertTriangle, Loader2, ShieldCheck, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { ticketApi } from '../api/ticketApi';
import type { TicketItemResponse } from '../types/ticket.types';

interface TransferTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketItemResponse | null;
  onSuccess: (updatedTicket: TicketItemResponse) => void;
}

export const TransferTicketModal: React.FC<TransferTicketModalProps> = ({
  isOpen,
  onClose,
  ticket,
  onSuccess,
}) => {
  const [receiverEmail, setReceiverEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !ticket) return null;

  const remainingTransfers = ticket.maxAllowedTransfers - ticket.transferCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!receiverEmail.trim()) {
      toast.error('Vui lòng nhập email người nhận vé.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await ticketApi.transferTicket({
        ticketItemId: ticket.id,
        receiverEmail: receiverEmail.trim(),
      });

      toast.success(
        `Đã chuyển nhượng vé thành công cho ${receiverEmail.trim()}! Mã QR cũ đã bị vô hiệu hóa.`
      );
      onSuccess(response);
      onClose();
      setReceiverEmail('');
    } catch {
      // Axios interceptor đã xử lý toast lỗi chi tiết từ backend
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
            <Send className="w-4 h-4 text-[#2DC275]" />
            <h3 className="text-sm font-bold text-white">Chuyển nhượng vé điện tử</h3>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Ticket Information Summary */}
          <div className="p-3.5 bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl text-xs space-y-1">
            <span className="text-[10px] text-[#71717A] uppercase font-bold tracking-wider block">
              Thông tin vé chuyển nhượng
            </span>
            <h4 className="font-extrabold text-sm text-[#000000] line-clamp-1">
              {ticket.eventTitle || 'Sự kiện âm nhạc'}
            </h4>
            <div className="flex items-center justify-between text-[#71717A] pt-1 border-t border-[#F4F4F5]">
              <span>Hạng vé: <strong className="text-[#18181B]">{ticket.ticketTypeName}</strong></span>
              <span className="font-mono text-[11px]">#{ticket.id.slice(0, 8)}...</span>
            </div>
            <div className="text-[11px] text-[#2DC275] font-semibold pt-0.5">
              Số lần chuyển nhượng còn lại: {remainingTransfers}/{ticket.maxAllowedTransfers} lần
            </div>
          </div>

          {/* Critical Security Warning */}
          <div className="p-3 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-[11px] text-[#92400E] leading-relaxed">
              <strong>Cơ chế bảo mật QR:</strong> Ngay sau khi chuyển nhượng, mã QR hiện tại của bạn sẽ bị <strong>hủy bỏ vĩnh viễn</strong>. Hệ thống sẽ sinh mã QR mới độc quyền gửi vào tài khoản của người nhận.
            </div>
          </div>

          {/* Receiver Email Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#18181B] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#2DC275]" />
              Email người nhận vé:
            </label>
            <input
              type="email"
              required
              placeholder="nhap.email.nguoinhan@gmail.com"
              value={receiverEmail}
              onChange={(e) => setReceiverEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-xs text-[#18181B] placeholder-[#A1A1AA] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275] transition-all"
            />
            <p className="text-[10px] text-[#71717A]">
              * Người nhận phải có tài khoản đã đăng ký trên hệ thống FlashTicket với email này.
            </p>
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
              disabled={isSubmitting || remainingTransfers <= 0}
              className="px-5 py-2 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Xác nhận chuyển nhượng</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

