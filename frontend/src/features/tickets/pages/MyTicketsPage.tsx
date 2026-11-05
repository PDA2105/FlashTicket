import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Search,
  Sparkles,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  PackageCheck,
} from 'lucide-react';
import { ticketApi } from '../api/ticketApi';
import type { TicketItemResponse } from '../types/ticket.types';
import { ETicketCard } from '../components/ETicketCard';
import { useAuthStore } from '../../auth/stores/authStore';

export const MyTicketsPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const [tickets, setTickets] = useState<TicketItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterStatus, setFilterStatus] = useState<'all' | 'valid' | 'used'>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const fetchMyTickets = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await ticketApi.getMyTickets();
      setTickets(data);
    } catch {
      setError('Không thể tải danh sách vé. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyTickets();
  }, [fetchMyTickets]);

  const handleTicketTransferred = (transferredTicketId: string) => {
    setTickets((prev) => prev.filter((t) => t.id !== transferredTicketId));
  };

  const handleTicketUpdated = (updatedTicket: TicketItemResponse) => {
    setTickets((prev) => {
      // Nếu vé đã được chuyển giao cho người dùng khác (chủ sở hữu mới)
      if (user?.id && updatedTicket.ownerId && updatedTicket.ownerId !== user.id) {
        return prev.filter((t) => t.id !== updatedTicket.id);
      }
      return prev.map((t) => (t.id === updatedTicket.id ? updatedTicket : t));
    });
  };

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // 1. Status Filter
      if (filterStatus === 'valid' && ticket.isUsed) return false;
      if (filterStatus === 'used' && !ticket.isUsed) return false;

      // 2. Search Term Filter
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const titleMatch = ticket.eventTitle?.toLowerCase().includes(term);
        const typeMatch = ticket.ticketTypeName?.toLowerCase().includes(term);
        const tokenMatch = ticket.qrCodeToken?.toLowerCase().includes(term);
        return titleMatch || typeMatch || tokenMatch;
      }

      return true;
    });
  }, [tickets, filterStatus, searchTerm]);

  return (
    <div className="min-h-screen bg-[#F7F7F7] py-8 sm:py-10">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Breadcrumb & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#2DC275]/20 text-[#2DC275] flex items-center justify-center">
                <Ticket className="w-5 h-5" />
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#000000]">
                Ví vé điện tử của tôi
              </h1>
            </div>
            <p className="text-xs text-[#71717A] mt-1">
              Quản lý toàn bộ vé sự kiện, xuất trình mã QR check-in tại cổng hoặc chuyển nhượng vé cho bạn bè.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchMyTickets}
              disabled={isLoading}
              className="p-2 bg-white border border-[#E4E4E7] rounded-lg text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Làm mới danh sách vé"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#2DC275] ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <Link
              to="/my-orders"
              className="px-3.5 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <PackageCheck className="w-3.5 h-3.5 text-[#71717A]" />
              <span>Lịch sử đơn hàng</span>
            </Link>

            <Link
              to="/"
              className="px-4 py-2 bg-[#2DC275] hover:bg-[#26AD67] rounded-lg text-xs font-bold text-[#000000] transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Săn vé mới</span>
            </Link>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-xl border border-[#E4E4E7] shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 bg-[#F4F4F5] p-1 rounded-lg w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                filterStatus === 'all'
                  ? 'bg-white text-[#000000] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#000000]'
              }`}
            >
              Tất cả ({tickets.length})
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus('valid')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                filterStatus === 'valid'
                  ? 'bg-white text-[#2DC275] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#000000]'
              }`}
            >
              Chưa sử dụng ({tickets.filter((t) => !t.isUsed).length})
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus('used')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                filterStatus === 'used'
                  ? 'bg-white text-[#71717A] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#000000]'
              }`}
            >
              Đã sử dụng ({tickets.filter((t) => t.isUsed).length})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo sự kiện, hạng vé..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs text-[#18181B] placeholder-[#A1A1AA] focus:outline-hidden focus:border-[#2DC275] focus:ring-1 focus:ring-[#2DC275] transition-all bg-[#FAFAFA]"
            />
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-44 bg-white border border-[#E4E4E7] rounded-2xl animate-pulse p-6 space-y-4"
              >
                <div className="h-4 w-40 bg-[#E4E4E7] rounded" />
                <div className="h-6 w-3/4 bg-[#E4E4E7] rounded" />
                <div className="h-4 w-1/2 bg-[#E4E4E7] rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="p-8 text-center bg-white rounded-2xl border border-[#FCA5A5] text-[#DC2626] space-y-3">
            <AlertCircle className="w-8 h-8 mx-auto" />
            <p className="text-sm font-bold">{error}</p>
            <button
              type="button"
              onClick={fetchMyTickets}
              className="px-4 py-2 bg-[#DC2626] text-white rounded-lg text-xs font-bold hover:bg-[#B91C1C] transition-colors"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredTickets.length === 0 && (
          <div className="p-12 text-center bg-white rounded-2xl border border-[#E4E4E7] space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mx-auto">
              <Ticket className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#000000]">
                {searchTerm || filterStatus !== 'all'
                  ? 'Không tìm thấy vé phù hợp bộ lọc'
                  : 'Bạn chưa có chiếc vé nào trong ví'}
              </h3>
              <p className="text-xs text-[#71717A] mt-1 max-w-sm mx-auto">
                {searchTerm || filterStatus !== 'all'
                  ? 'Thử thay đổi từ khóa tìm kiếm hoặc chọn bộ lọc trạng thái khác.'
                  : 'Hãy khám phá các concert, liveshow và sự kiện hot nhất đang mở bán trên FlashTicket.'}
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2DC275] hover:bg-[#26AD67] text-[#000000] text-xs font-bold rounded-lg transition-colors shadow-xs"
            >
              <span>Khám phá sự kiện ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Ticket List */}
        {!isLoading && !error && filteredTickets.length > 0 && (
          <div className="space-y-4">
            {filteredTickets.map((ticket) => (
              <ETicketCard
                key={ticket.id}
                ticket={ticket}
                onTicketUpdated={handleTicketUpdated}
                onTicketTransferred={handleTicketTransferred}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
