import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, MapPin, Sparkles, Copy, Check, Ticket, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import type { IssuedTicketResponse } from '../types/payment.types';
import { formatDateTime } from '../../../utils/formatters';

interface IssuedTicketCardProps {
  ticket: IssuedTicketResponse;
}

export const IssuedTicketCard: React.FC<IssuedTicketCardProps> = ({ ticket }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(ticket.ticketCode);
    setCopied(true);
    toast.success('Đã sao chép mã vé điện tử!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden shadow-xs hover:border-[#27272A] transition-all flex flex-col md:flex-row relative">
      {/* Cạnh lượn sóng phân cách vé kiểu vé xem hòa nhạc */}
      <div className="hidden md:block absolute top-1/2 -translate-y-1/2 left-[calc(100%-200px)] -ml-3 w-6 h-6 bg-[#F7F7F7] rounded-full z-10 border border-[#E4E4E7]" />

      {/* Thông tin sự kiện và hạng vé */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
              <Sparkles className="w-3 h-3" /> {ticket.ticketTypeName || 'Vé sự kiện'}
            </span>

            {ticket.isUsed ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F4F4F5] text-[#71717A] border border-[#E4E4E7]">
                Đã sử dụng
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ECFDF5] text-[#059669] border border-[#6EE7B7]">
                <ShieldCheck className="w-3 h-3" /> Hợp lệ / Sẵn sàng Check-in
              </span>
            )}
          </div>

          <h3 className="text-lg font-extrabold text-[#000000] mt-3 tracking-tight">
            {ticket.eventName || 'Sự kiện FlashTicket'}
          </h3>

          <div className="mt-3 space-y-1.5 text-xs text-[#71717A]">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[#2DC275] shrink-0" />
              <span>{ticket.eventDate ? formatDateTime(ticket.eventDate) : 'Thời gian thông báo sau'}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
              <span>{ticket.eventLocation || 'Địa điểm tổ chức sự kiện'}</span>
            </div>
          </div>
        </div>

        {/* Mã vé & Button Copy */}
        <div className="pt-3 border-t border-[#F4F4F5] flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase font-bold text-[#A1A1AA] block">Mã vé (Ticket Code)</span>
            <span className="font-mono text-sm font-extrabold text-[#18181B] tracking-wider">
              {ticket.ticketCode}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#18181B] bg-[#F4F4F5] hover:bg-[#E4E4E7] rounded-md transition-colors cursor-pointer"
            title="Sao chép mã vé"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-[#2DC275]" />
                <span className="text-[#2DC275]">Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Sao chép</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Cột QR Code bên phải */}
      <div className="bg-[#FAFAFA] border-t md:border-t-0 md:border-l border-[#E4E4E7] p-6 flex flex-col items-center justify-center min-w-[200px] text-center">
        <div className="bg-white p-2.5 rounded-xl border border-[#E4E4E7] shadow-xs">
          <QRCodeSVG
            value={ticket.ticketCode}
            size={130}
            level="H"
            includeMargin={true}
          />
        </div>
        <div className="mt-2 text-center">
          <span className="text-[10px] font-semibold text-[#71717A] flex items-center justify-center gap-1">
            <Ticket className="w-3 h-3 text-[#2DC275]" /> Quét mã để vào cổng
          </span>
          <span className="text-[10px] text-[#A1A1AA] block mt-0.5">
            Cấp lúc: {formatDateTime(ticket.issuedAt)}
          </span>
        </div>
      </div>
    </div>
  );
};
