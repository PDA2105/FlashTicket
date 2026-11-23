import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  Send,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  Tag,
  Ban,
} from 'lucide-react';
import toast from 'react-hot-toast';
import type { TicketItemResponse } from '../types/ticket.types';
import { TransferTicketModal } from './TransferTicketModal';
import { CheckInModal } from './CheckInModal';
import { ListForResaleModal } from '../../resale/components/ListForResaleModal';
import { CancelResaleModal } from '../../resale/components/CancelResaleModal';
import { resaleApi } from '../../resale/api/resaleApi';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';

interface ETicketCardProps {
  ticket: TicketItemResponse;
  onTicketUpdated?: (updatedTicket: TicketItemResponse) => void;
  onTicketTransferred?: (transferredTicketId: string) => void;
}

export const ETicketCard: React.FC<ETicketCardProps> = ({
  ticket,
  onTicketUpdated,
  onTicketTransferred,
}) => {
  const [currentTicket, setCurrentTicket] = useState<TicketItemResponse>(ticket);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [isResaleModalOpen, setIsResaleModalOpen] = useState(false);
  const [isCancelResaleModalOpen, setIsCancelResaleModalOpen] = useState(false);
  const [isCancellingResale, setIsCancellingResale] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    currentTicket.qrCodeToken
  )}&margin=4`;

  const handleCopyToken = () => {
    navigator.clipboard.writeText(currentTicket.qrCodeToken);
    setCopiedToken(true);
    toast.success('Đã sao chép mã bảo mật vé!');
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleConfirmCancelResale = async () => {
    setIsCancellingResale(true);
    try {
      await resaleApi.cancelListingByTicket(currentTicket.id);
      toast.success('Đã hủy đăng bán lại vé thành công! Mã QR đã được mở khóa và trở về ví vé.');
      const updated = { ...currentTicket, isListedForResale: false };
      setCurrentTicket(updated);
      onTicketUpdated?.(updated);
      setIsCancelResaleModalOpen(false);
    } catch {
      // Axios interceptor đã xử lý toast lỗi chi tiết
    } finally {
      setIsCancellingResale(false);
    }
  };

  const handleUpdate = (updated: TicketItemResponse) => {
    setCurrentTicket(updated);
    onTicketUpdated?.(updated);
  };

  const handleTransferSuccess = (transferredTicket: TicketItemResponse) => {
    if (onTicketTransferred) {
      onTicketTransferred(transferredTicket.id);
    } else {
      handleUpdate(transferredTicket);
    }
  };

  const isTransferable =
    !currentTicket.isUsed &&
    currentTicket.transferCount < currentTicket.maxAllowedTransfers;

  return (
    <>
      <div className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden shadow-xs hover:border-[#27272A] transition-all flex flex-col md:flex-row relative">
        {/* Left Side: Event & Ticket Information */}
        <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
                <Sparkles className="w-3 h-3" /> {currentTicket.ticketTypeName || 'Hạng vé sự kiện'}
              </span>

              {/* Status Badge */}
              {currentTicket.isUsed ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F4F4F5] text-[#71717A] border border-[#E4E4E7]">
                  <AlertCircle className="w-3 h-3 text-[#71717A]" /> Đã sử dụng / Đổi vé cứng
                </span>
              ) : currentTicket.isListedForResale ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                  <Tag className="w-3 h-3" /> Đang đăng bán trên sàn Resale
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
                  <CheckCircle2 className="w-3 h-3 text-[#2DC275]" /> Hợp lệ (Chưa sử dụng)
                </span>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-extrabold text-[#000000] mt-2 line-clamp-2">
              {currentTicket.eventTitle || 'Sự kiện âm nhạc FlashTicket'}
            </h3>

            <div className="mt-3 space-y-1.5 text-xs text-[#71717A]">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2DC275] shrink-0" />
                <span>
                  Thời gian: {currentTicket.eventStartTime ? formatDateTime(currentTicket.eventStartTime) : 'Theo thông báo BTC'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#2DC275] shrink-0" />
                <span className="line-clamp-1">
                  Địa điểm: {currentTicket.eventLocation || 'Trung tâm Hội chợ và Triển lãm Sài Gòn (SECC)'}
                </span>
              </div>
            </div>
          </div>

          {/* Ticket Metadata Bar */}
          <div className="pt-3 border-t border-[#F4F4F5] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-[10px] text-[#71717A] uppercase font-bold block">Chủ sở hữu</span>
              <strong className="text-[#18181B] font-bold text-xs">{currentTicket.ownerName || 'Khách hàng'}</strong>
            </div>

            <div>
              <span className="text-[10px] text-[#71717A] uppercase font-bold block">Giá vé gốc</span>
              <strong className="text-[#000000] font-extrabold text-xs">
                {currentTicket.price ? formatCurrency(currentTicket.price) : '0 ₫'}
              </strong>
            </div>

            <div>
              <span className="text-[10px] text-[#71717A] uppercase font-bold block">Chuyển nhượng</span>
              <span className="text-xs font-semibold text-[#71717A]">
                {currentTicket.transferCount}/{currentTicket.maxAllowedTransfers} lần
              </span>
            </div>
          </div>
        </div>

        {/* Perforated Separator (Dashed border + semi-circle cutouts) */}
        <div className="relative border-t md:border-t-0 md:border-l border-dashed border-[#E4E4E7] flex md:flex-col items-center justify-center">
          <div className="hidden md:block absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#F7F7F7] border border-[#E4E4E7] z-10" />
          <div className="hidden md:block absolute -bottom-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#F7F7F7] border border-[#E4E4E7] z-10" />
        </div>

        {/* Right Side: QR Code & Verification Action */}
        <div className="w-full md:w-56 p-5 sm:p-6 bg-[#FAFAFA] flex flex-col items-center justify-between gap-3 text-center">
          <div className="space-y-2 flex flex-col items-center">
            {/* QR Code Container */}
            <div className={`p-2 bg-white rounded-xl border border-[#E4E4E7] shadow-2xs relative ${currentTicket.isUsed ? 'opacity-40 grayscale' : ''}`}>
              <img
                src={qrImageUrl}
                alt="Ticket QR Code"
                className="w-32 h-32 object-contain"
                loading="lazy"
              />
              {currentTicket.isUsed && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl backdrop-blur-2xs">
                  <span className="text-white font-extrabold text-[11px] uppercase tracking-wider px-2 py-1 bg-red-600 rounded">
                    Đã hủy vé / Đã dùng
                  </span>
                </div>
              )}
              {currentTicket.isListedForResale && !currentTicket.isUsed && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 rounded-xl backdrop-blur-2xs p-2 text-center">
                  <span className="text-white font-extrabold text-[10px] uppercase tracking-wider px-2.5 py-1 bg-[#D97706] rounded-md shadow-xs">
                    Đang đăng bán
                  </span>
                  <span className="text-[10px] text-white/90 mt-1 font-medium">QR tạm khóa</span>
                </div>
              )}
            </div>

            {/* Token Code */}
            <div className="flex items-center gap-1.5 text-xs text-[#71717A]">
              <span className="font-mono text-[11px] font-bold text-[#18181B]">
                #{currentTicket.qrCodeToken.slice(0, 8)}...
              </span>
              <button
                type="button"
                onClick={handleCopyToken}
                className="p-1 hover:text-[#000000] rounded hover:bg-[#E4E4E7] transition-colors cursor-pointer"
                title="Sao chép Token vé"
              >
                {copiedToken ? (
                  <Check className="w-3 h-3 text-[#2DC275]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="w-full space-y-2">
            {currentTicket.isListedForResale ? (
              <button
                type="button"
                onClick={() => setIsCancelResaleModalOpen(true)}
                className="w-full py-2 px-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-bold text-[#DC2626] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs active:scale-[0.98]"
              >
                <Ban className="w-3.5 h-3.5 text-[#DC2626]" />
                <span>Hủy đăng bán lại vé</span>
              </button>
            ) : (
              <>
                {isTransferable && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsResaleModalOpen(true)}
                      className="w-full py-1.5 px-3 rounded-lg border border-[#2DC275] hover:bg-[#EAFBF2] text-xs font-bold text-[#000000] bg-white transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Tag className="w-3.5 h-3.5 text-[#2DC275]" />
                      <span>Đăng bán lại vé</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsTransferModalOpen(true)}
                      className="w-full py-1.5 px-3 rounded-lg border border-[#E4E4E7] hover:border-[#000000] text-xs font-bold text-[#18181B] bg-white hover:bg-[#F4F4F5] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Send className="w-3.5 h-3.5 text-[#2DC275]" />
                      <span>Chuyển nhượng vé</span>
                    </button>
                  </>
                )}

                {!currentTicket.isUsed && (
                  <button
                    type="button"
                    onClick={() => setIsCheckInModalOpen(true)}
                    className="w-full py-2 px-3 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center cursor-pointer shadow-2xs active:scale-[0.98]"
                  >
                    <span>Mã QR Check-in / Vào cửa</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal Hủy đăng bán lại vé */}
      <CancelResaleModal
        isOpen={isCancelResaleModalOpen}
        onClose={() => setIsCancelResaleModalOpen(false)}
        onConfirm={handleConfirmCancelResale}
        isLoading={isCancellingResale}
        eventTitle={currentTicket.eventTitle}
        ticketTypeName={currentTicket.ticketTypeName}
        resalePrice={currentTicket.resalePrice}
      />

      {/* Modal Đăng bán lại vé trên sàn Resale */}
      <ListForResaleModal
        isOpen={isResaleModalOpen}
        onClose={() => setIsResaleModalOpen(false)}
        ticket={currentTicket}
        onSuccess={() => {
          const updated = { ...currentTicket, isListedForResale: true };
          setCurrentTicket(updated);
          onTicketUpdated?.(updated);
        }}
      />

      {/* Modal Chuyển nhượng vé */}
      <TransferTicketModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        ticket={currentTicket}
        onSuccess={handleTransferSuccess}
      />

      {/* Modal Đổi vé cứng / Soát vé */}
      <CheckInModal
        isOpen={isCheckInModalOpen}
        onClose={() => setIsCheckInModalOpen(false)}
        ticket={currentTicket}
        onSuccess={handleUpdate}
      />
    </>
  );
};
