import React from 'react';
import { Minus, Plus, Ticket as TicketIcon, Loader2, AlertCircle } from 'lucide-react';
import type { TicketDto } from '../types/event.types';
import { formatCurrency } from '../../../utils/formatters';

interface TicketSelectorProps {
  tickets: TicketDto[];
  selectedTickets: Record<string, number>;
  onQuantityChange: (ticketTypeId: string, newQuantity: number) => void;
  onCheckout: () => void;
  isSubmitting: boolean;
  maxPerOrder?: number;
}

export const TicketSelector: React.FC<TicketSelectorProps> = ({
  tickets,
  selectedTickets,
  onQuantityChange,
  onCheckout,
  isSubmitting,
  maxPerOrder = 10,
}) => {
  // Tính tổng số lượng vé đã chọn
  const totalTickets = Object.values(selectedTickets).reduce((sum, qty) => sum + qty, 0);

  // Tính tổng số tiền tạm tính preview (Client side)
  const totalPrice = tickets.reduce((sum, ticket) => {
    const qty = selectedTickets[ticket.id] || 0;
    return sum + qty * ticket.price;
  }, 0);

  const handleIncrease = (ticket: TicketDto) => {
    const currentQty = selectedTickets[ticket.id] || 0;
    const maxAllowed = Math.min(ticket.availableQuantity, maxPerOrder);
    if (currentQty < maxAllowed && totalTickets < maxPerOrder) {
      onQuantityChange(ticket.id, currentQty + 1);
    }
  };

  const handleDecrease = (ticket: TicketDto) => {
    const currentQty = selectedTickets[ticket.id] || 0;
    if (currentQty > 0) {
      onQuantityChange(ticket.id, currentQty - 1);
    }
  };

  return (
    <div id="ticket-selector-section" className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
        <div>
          <h2 className="text-lg font-bold text-[#000000] flex items-center gap-2">
            <TicketIcon className="w-5 h-5 text-[#2DC275]" />
            Bảng giá & Chọn hạng vé
          </h2>
          <p className="text-xs text-[#71717A] mt-0.5">
            Tối đa {maxPerOrder} vé cho mỗi lần đặt chỗ
          </p>
        </div>
        {totalTickets >= maxPerOrder && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97706] bg-[#FEF3C7] px-2 py-0.5 rounded-md border border-[#FDE68A]">
            <AlertCircle className="w-3 h-3" />
            Đã đạt tối đa
          </span>
        )}
      </div>

      {/* Danh sách các hạng vé với kích thước đồng nhất */}
      <div className="space-y-3">
        {tickets.map((ticket) => {
          const isSoldOut = ticket.availableQuantity <= 0;
          const quantity = selectedTickets[ticket.id] || 0;
          const maxAllowed = Math.min(ticket.availableQuantity, maxPerOrder);
          const canIncrease = !isSoldOut && quantity < maxAllowed && totalTickets < maxPerOrder && !isSubmitting;
          const canDecrease = quantity > 0 && !isSubmitting;

          return (
            <div
              key={ticket.id}
              className={`p-4 rounded-lg border transition-all duration-200 flex flex-col justify-between ${
                isSoldOut
                  ? 'bg-[#FAFAFA] border-[#E4E4E7] opacity-65'
                  : quantity > 0
                  ? 'bg-white border-[#2DC275] shadow-xs ring-1 ring-[#2DC275]/25'
                  : 'bg-white border-[#E4E4E7] hover:border-[#27272A]'
              }`}
            >
              {/* Hàng 1: Tên hạng vé & Badge trạng thái tồn kho */}
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-base text-[#000000] tracking-tight truncate">
                  {ticket.ticketType}
                </span>

                {isSoldOut ? (
                  <span className="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded bg-[#FEE2E2] text-[#DC2626] border border-[#FCA5A5] whitespace-nowrap">
                    Hết vé
                  </span>
                ) : ticket.availableQuantity <= 5 ? (
                  <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] whitespace-nowrap">
                    Chỉ còn {ticket.availableQuantity} vé
                  </span>
                ) : (
                  <span className="shrink-0 text-[11px] font-medium text-[#71717A] bg-[#F4F4F5] px-2 py-0.5 rounded whitespace-nowrap">
                    Còn {ticket.availableQuantity} vé
                  </span>
                )}
              </div>

              {/* Hàng 2: Giá tiền niêm yết & Bộ Stepper tăng giảm */}
              <div className="mt-3 pt-2.5 border-t border-[#F4F4F5] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-1">
                    <span className="text-base font-extrabold text-[#000000]">
                      {formatCurrency(ticket.price)}
                    </span>
                    <span className="text-xs text-[#71717A]">/ vé</span>
                  </div>
                  {quantity > 0 && (
                    <span className="text-xs font-bold text-[#2DC275] block mt-0.5 truncate">
                      {formatCurrency(quantity * ticket.price)}
                    </span>
                  )}
                </div>

                {/* Bộ nút stepper tăng giảm kích thước cố định */}
                <div className="flex items-center bg-[#F4F4F5] rounded-md border border-[#E4E4E7] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDecrease(ticket)}
                    disabled={!canDecrease}
                    aria-label="Giảm số lượng"
                    className="w-8 h-8 rounded flex items-center justify-center text-[#18181B] hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <span className="w-9 text-center text-sm font-bold text-[#000000] select-none">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleIncrease(ticket)}
                    disabled={!canIncrease}
                    aria-label="Tăng số lượng"
                    className="w-8 h-8 rounded flex items-center justify-center text-[#18181B] hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tổng kết giỏ vé & Nút CTA trong card */}
      <div className="pt-4 border-t border-[#E4E4E7] space-y-4">
        <div className="flex items-center justify-between text-xs text-[#71717A]">
          <span>Tổng số vé đã chọn</span>
          <span className="font-bold text-[#000000] text-sm">{totalTickets} vé</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#71717A]">Tổng tiền tạm tính</span>
          <span className="text-xl font-extrabold text-[#000000] tracking-tight">
            {formatCurrency(totalPrice)}
          </span>
        </div>

        <button
          type="button"
          onClick={onCheckout}
          disabled={totalTickets === 0 || isSubmitting}
          className="w-full py-3 px-4 rounded-md font-bold text-sm text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#000000]" />
              <span>Đang xử lý đặt vé...</span>
            </>
          ) : (
            <>
              <TicketIcon className="w-4 h-4" />
              <span>Tiến hành Đặt vé</span>
            </>
          )}
        </button>
      </div>

      {/* Thanh Sticky Bar nổi trên Mobile khi đã chọn vé */}
      {totalTickets > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E4E7] shadow-xl py-3 px-4 sm:px-6 lg:hidden">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] text-[#71717A] block leading-none">
                {totalTickets} vé đã chọn
              </span>
              <span className="text-base font-extrabold text-[#000000] block mt-0.5">
                {formatCurrency(totalPrice)}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-md font-bold text-xs text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <TicketIcon className="w-3.5 h-3.5" />
              )}
              <span>Đặt vé ngay</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
