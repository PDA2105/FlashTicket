import React from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import type { EventSummaryDto } from '../types/event.types';

interface EventCardProps {
  event: EventSummaryDto;
}

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  // Định dạng ngày giờ tiếng Việt
  const eventDate = new Date(event.startTime);
  const formattedDate = eventDate.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const formattedTime = eventDate.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="group bg-white rounded-lg border border-[#E4E4E7] overflow-hidden hover:border-[#A1A1AA] hover:shadow-sm transition-all duration-200 flex flex-col cursor-pointer">
      {/* 1. Image Container (Tỉ lệ chuẩn 16:9) */}
      <div className="relative aspect-video w-full bg-[#F4F4F5] overflow-hidden">
        {/* Placeholder banner sự kiện chuyên nghiệp, thanh lịch (Không gradient loè loẹt) */}
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#27272A] text-white p-4 text-center group-hover:scale-102 transition-transform duration-300">
          <Ticket className="w-8 h-8 text-[#2DC275] mb-2 opacity-80" />
          <span className="text-xs font-semibold tracking-wider uppercase text-[#E4E4E7] line-clamp-1">
            {event.location || 'Sự kiện trực tiếp'}
          </span>
        </div>

        {/* Badge trạng thái mở bán tinh gọn */}
        <div className="absolute top-2.5 left-2.5">
          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#000000] text-white tracking-wide">
            ĐANG MỞ BÁN
          </span>
        </div>
      </div>

      {/* 2. Content Info */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Tiêu đề sự kiện */}
          <h3 className="text-base font-bold text-[#18181B] group-hover:text-[#2DC275] transition-colors line-clamp-2 leading-snug">
            {event.title}
          </h3>

          {/* Ngày & Giờ */}
          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#71717A]">
            <Calendar className="w-3.5 h-3.5 text-[#2DC275] shrink-0" />
            <span>{formattedDate} • {formattedTime}</span>
          </div>

          {/* Địa điểm */}
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#71717A]">
            <MapPin className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" />
            <span className="line-clamp-1">{event.location}</span>
          </div>
        </div>

        {/* Giá vé & Nút hành động */}
        <div className="mt-4 pt-3 border-t border-[#E4E4E7] flex items-center justify-between">
          <div>
            <span className="text-[11px] text-[#71717A] uppercase font-medium block">Từ</span>
            <span className="text-sm font-bold text-[#18181B]">
              Vé đang mở bán
            </span>
          </div>

          <button
            type="button"
            className="px-3 py-1.5 rounded-md text-xs font-bold bg-[#2DC275] hover:bg-[#26AD67] text-[#000000] transition-colors active:scale-95"
          >
            Mua vé ngay
          </button>
        </div>
      </div>
    </div>
  );
};
