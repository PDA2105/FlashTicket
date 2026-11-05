import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  AlertCircle,
  ShoppingCart,
  User,
  Ban,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../auth/stores/authStore';
import { resaleApi } from '../api/resaleApi';
import type { ResaleListing } from '../types/resale.types';
import { BuyResaleTicketModal } from '../components/BuyResaleTicketModal';
import { CancelResaleModal } from '../components/CancelResaleModal';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';

export const ResaleEventDetailPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const user = useAuthStore((state) => state.user);

  const [listings, setListings] = useState<ResaleListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [listingToCancel, setListingToCancel] = useState<ResaleListing | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Selected ticket type filter
  const [selectedTicketType, setSelectedTicketType] = useState<string>('all');

  // Selected listing for purchase modal
  const [selectedListing, setSelectedListing] = useState<ResaleListing | null>(null);

  const fetchListings = useCallback(async () => {
    if (!eventId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await resaleApi.getListingsByEvent(eventId);
      setListings(data);
    } catch {
      setError('Không thể tải danh sách vé bán lại của sự kiện này.');
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  const handleConfirmCancel = async () => {
    if (!listingToCancel) return;

    setIsCancelling(true);
    try {
      await resaleApi.cancelListing(listingToCancel.id);
      toast.success('Đã hủy đăng bán lại vé thành công!');
      setListingToCancel(null);
      await fetchListings();
    } catch {
      // Handled by axios toast
    } finally {
      setIsCancelling(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  // Extract unique ticket types
  const ticketTypes = useMemo(() => {
    const types = new Set<string>();
    listings.forEach((l) => types.add(l.ticketTypeName));
    return Array.from(types);
  }, [listings]);

  const filteredListings = useMemo(() => {
    if (selectedTicketType === 'all') return listings;
    return listings.filter((l) => l.ticketTypeName === selectedTicketType);
  }, [listings, selectedTicketType]);

  const firstListing = listings[0];
  const eventTitle = firstListing?.eventTitle || 'Sự kiện âm nhạc';
  const eventLocation = firstListing?.eventLocation || '';
  const eventStartTime = firstListing?.eventStartTime;

  return (
    <div className="min-h-screen bg-[#F7F7F7] py-8 sm:py-10">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/resale-tickets"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#71717A] hover:text-[#000000] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Sàn Vé Resale
          </Link>

          <Link
            to="/my-tickets"
            className="text-xs font-bold text-[#2DC275] hover:text-[#26AD67] transition-colors"
          >
            Đăng bán vé của tôi &rarr;
          </Link>
        </div>

        {/* Event Header Banner (Ticketbox Style) */}
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-6 sm:p-8 shadow-xs overflow-hidden relative">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
                Vé chuyển nhượng chính chủ
              </span>
              <span className="text-xs font-semibold text-[#71717A]">
                {listings.length} vé đang mở bán
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#000000] tracking-tight">
              {eventTitle}
            </h1>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#71717A]">
              {eventStartTime && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#2DC275]" />
                  <span className="font-medium text-[#18181B]">
                    {formatDateTime(eventStartTime)}
                  </span>
                </div>
              )}

              {eventLocation && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#71717A]" />
                  <span>{eventLocation}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Resale Guarantee Banner (Security Assurance) */}
        <div className="p-4 sm:p-5 bg-[#000000] text-white rounded-2xl border border-[#27272A] flex items-start gap-3.5 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-[#2DC275]/20 text-[#2DC275] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="text-xs leading-relaxed space-y-1">
            <h4 className="font-extrabold text-sm text-white">
              Bảo chứng an toàn 100% bởi FlashTicket Resale Guarantee
            </h4>
            <p className="text-[#A1A1AA]">
              Mọi vé bán lại trên sàn đều được quản lý trực tiếp bằng mã định danh trong hệ thống.
              Ngay khi bạn xác nhận mua vé, <strong>mã QR cũ của người bán sẽ lập tức bị hủy bỏ</strong> và hệ thống sẽ <strong>sinh mã QR hoàn toàn mới</strong> gửi độc quyền vào Ví vé của bạn, loại bỏ 100% rủi ro vé giả.
            </p>
          </div>
        </div>

        {/* Filter bar for ticket types */}
        {ticketTypes.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-xs font-bold text-[#71717A] shrink-0">Lọc hạng vé:</span>
            <button
              type="button"
              onClick={() => setSelectedTicketType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedTicketType === 'all'
                  ? 'bg-[#000000] text-white'
                  : 'bg-white border border-[#E4E4E7] text-[#71717A] hover:text-[#000000]'
              }`}
            >
              Tất cả ({listings.length})
            </button>
            {ticketTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedTicketType(type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  selectedTicketType === type
                    ? 'bg-[#000000] text-white'
                    : 'bg-white border border-[#E4E4E7] text-[#71717A] hover:text-[#000000]'
                }`}
              >
                {type} ({listings.filter((l) => l.ticketTypeName === type).length})
              </button>
            ))}
          </div>
        )}

        {/* Listings Content */}
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 bg-white border border-[#E4E4E7] rounded-2xl animate-pulse p-6"
              />
            ))}
          </div>
        )}

        {error && !isLoading && (
          <div className="p-8 text-center bg-white rounded-2xl border border-[#FCA5A5] text-[#DC2626] space-y-3">
            <AlertCircle className="w-8 h-8 mx-auto" />
            <p className="text-sm font-bold">{error}</p>
            <button
              type="button"
              onClick={fetchListings}
              className="px-4 py-2 bg-[#DC2626] text-white rounded-lg text-xs font-bold hover:bg-[#B91C1C]"
            >
              Thử lại
            </button>
          </div>
        )}

        {!isLoading && !error && filteredListings.length === 0 && (
          <div className="p-12 text-center bg-white rounded-2xl border border-[#E4E4E7] space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mx-auto">
              <Ticket className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#000000]">
                Hiện không còn vé bán lại nào cho sự kiện này
              </h3>
              <p className="text-xs text-[#71717A] mt-1 max-w-sm mx-auto">
                Các vé trước đó đã được người dùng khác mua hết hoặc người bán đã hủy niêm yết.
              </p>
            </div>
            <Link
              to="/resale-tickets"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2DC275] hover:bg-[#26AD67] text-[#000000] text-xs font-bold rounded-lg transition-colors"
            >
              <span>Xem các sự kiện khác trên sàn Resale</span>
            </Link>
          </div>
        )}

        {/* Listings List (Ticketbox Resale Rows) */}
        {!isLoading && !error && filteredListings.length > 0 && (
          <div className="space-y-3.5">
            {filteredListings.map((listing) => (
              <div
                key={listing.id}
                className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 hover:border-[#27272A] hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                {/* Left: Ticket Type & Seller info */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0] flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {listing.ticketTypeName}
                    </span>

                    {listing.sellerId === user?.id && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                        Vé của bạn
                      </span>
                    )}

                    {listing.discountPercent > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                        Tiết kiệm {listing.discountPercent}%
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-[#71717A]">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      Người bán: <strong className="text-[#18181B]">{listing.sellerId === user?.id ? 'Bạn' : listing.sellerName}</strong>
                    </span>
                    <span>•</span>
                    <span>Đăng lúc: {formatDateTime(listing.createdAt)}</span>
                  </div>

                  {listing.note && (
                    <p className="text-xs text-[#71717A] italic bg-[#FAFAFA] p-2 rounded-lg border border-[#F4F4F5] max-w-xl">
                      &ldquo;{listing.note}&rdquo;
                    </p>
                  )}
                </div>

                {/* Right: Pricing & CTA Button */}
                <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#F4F4F5]">
                  <div className="text-left sm:text-right">
                    <div className="text-[11px] text-[#71717A] line-through">
                      Giá gốc: {formatCurrency(listing.originalPrice)}
                    </div>
                    <div className="text-xl font-extrabold text-[#000000]">
                      {formatCurrency(listing.resalePrice)}
                    </div>
                  </div>

                  {listing.sellerId === user?.id ? (
                    <button
                      type="button"
                      onClick={() => setListingToCancel(listing)}
                      className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-[#DC2626] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FCA5A5] transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-[0.98]"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Hủy bán vé</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedListing(listing)}
                      className="px-6 py-2.5 rounded-xl text-xs font-extrabold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-[0.98]"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Mua ngay</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Hủy Đăng Bán Lại Vé */}
      <CancelResaleModal
        isOpen={!!listingToCancel}
        onClose={() => setListingToCancel(null)}
        onConfirm={handleConfirmCancel}
        isLoading={isCancelling}
        eventTitle={listingToCancel?.eventTitle}
        ticketTypeName={listingToCancel?.ticketTypeName}
        resalePrice={listingToCancel?.resalePrice}
      />

      {/* Modal Mua Vé Resale */}
      <BuyResaleTicketModal
        isOpen={!!selectedListing}
        onClose={() => setSelectedListing(null)}
        listing={selectedListing}
        onSuccess={fetchListings}
      />
    </div>
  );
};
