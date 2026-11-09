import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import type { EventSummaryDto } from '../types/event.types';
import {
  formatCurrency,
  formatEventDate,
  extractEventImage,
  getEventStatus,
  getEventSaleStatus,
  DEFAULT_EVENT_IMAGE,
} from '../../../utils/formatters';

interface EventCardProps {
  event: EventSummaryDto;
}

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  const imageUrl = extractEventImage(event.description);
  const statusInfo = getEventStatus(event.startTime, event.endTime);
  const saleStatusInfo = getEventSaleStatus(event);
  const isEnded = saleStatusInfo.status === 'ENDED';
  const isComingSoon = saleStatusInfo.status === 'COMING_SOON';
  const isSoldOut = saleStatusInfo.status === 'SOLD_OUT';

  return (
    <Link
      to={`/events/${event.id}`}
      className={`group bg-white rounded-lg border border-[#E4E4E7] overflow-hidden flex flex-col transition-all duration-200 hover:border-[#18181B] hover:shadow-md cursor-pointer block ${
        isEnded ? 'opacity-90' : ''
      }`}
    >
      {/* Aspect Ratio 16:9 Event Imagery */}
      <div className="relative aspect-[16/9] w-full bg-[#27272A] overflow-hidden">
        <img
          src={imageUrl}
          alt={event.title}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
            isEnded ? 'grayscale-[30%]' : ''
          }`}
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = DEFAULT_EVENT_IMAGE;
          }}
        />

        {/* Tag trạng thái mở bán (Góc trên bên trái) */}
        <div className="absolute top-2.5 left-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-bold backdrop-blur-xs shadow-xs ${saleStatusInfo.badgeClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${saleStatusInfo.dotClass}`} />
            {saleStatusInfo.label}
          </span>
        </div>

        {/* Trạng thái diễn ra trực tiếp (Góc trên bên phải - nếu đang diễn ra) */}
        {statusInfo.status === 'HAPPENING' && (
          <div className="absolute top-2.5 right-2.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#DC2626] text-white shadow-xs animate-pulse">
              LIVE
            </span>
          </div>
        )}
      </div>

      {/* Event Details */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-base text-[#000000] tracking-tight line-clamp-2 group-hover:text-[#2DC275] transition-colors leading-snug">
            {event.title}
          </h3>

          <div className="mt-2.5 space-y-1.5 text-xs text-[#71717A]">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#2DC275] shrink-0" />
              <span>{formatEventDate(event.startTime)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
              <span className="line-clamp-1">{event.location}</span>
            </div>
          </div>
        </div>

        {/* Footer: Price & Action */}
        <div className="mt-4 pt-3 border-t border-[#F4F4F5] flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#71717A] block leading-none">
              {isEnded ? 'Giá vé' : 'Giá khởi điểm'}
            </span>
            <span className="text-sm font-extrabold text-[#000000] mt-0.5 block">
              {formatCurrency(event.minPrice)}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-md transition-all active:scale-[0.98] ${
              isEnded
                ? 'bg-[#F4F4F5] text-[#71717A] border border-[#E4E4E7]'
                : isSoldOut
                ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                : isComingSoon
                ? 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]'
                : 'text-[#000000] bg-[#2DC275] group-hover:bg-[#26AD67]'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>
              {isEnded
                ? 'Xem sự kiện'
                : isSoldOut
                ? 'Đã hết vé'
                : isComingSoon
                ? 'Xem thông tin'
                : 'Mua vé'}
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
};
