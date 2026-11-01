import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import type { EventSummaryDto } from '../types/event.types';

interface EventCardProps {
  event: EventSummaryDto;
}

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  // Format ngày tháng hiển thị thân thiện tiếng Việt
  const formatEventDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('vi-VN', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch {
      return dateString;
    }
  };

  // Format tiền tệ Việt Nam Đồng
  const formatCurrency = (amount?: number) => {
    if (typeof amount !== 'number' || amount <= 0) return 'Đang cập nhật';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  return (
    <div className="group bg-white rounded-lg border border-[#E4E4E7] overflow-hidden flex flex-col transition-all duration-200 hover:border-[#18181B] hover:shadow-sm">
      {/* Aspect Ratio 16:9 Event Imagery */}
      <div className="relative aspect-[16/9] w-full bg-[#27272A] overflow-hidden">
        <img
          src={`https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=800&q=80`}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute top-2.5 right-2.5 bg-black/75 backdrop-blur-xs text-white text-[11px] font-semibold px-2 py-0.5 rounded">
          Sắp diễn ra
        </div>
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
              Giá khởi điểm
            </span>
            <span className="text-sm font-extrabold text-[#000000] mt-0.5 block">
              {formatCurrency(event.minPrice)}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-all active:scale-[0.98]"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Mua vé</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
