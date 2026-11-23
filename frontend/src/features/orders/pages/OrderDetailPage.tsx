import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Ticket,
  Copy,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Ban,
  Clock,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { orderApi } from '../api/orderApi';
import type { OrderResponse } from '../types/order.types';
import { OrderCountdown } from '../components/OrderCountdown';
import { CancelOrderModal } from '../components/CancelOrderModal';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { ticketApi } from '../../tickets/api/ticketApi';
import type { TicketItemResponse } from '../../tickets/types/ticket.types';
import { ETicketCard } from '../../tickets/components/ETicketCard';
import { paymentApi } from '../../payments/api/paymentApi';
import type { IssuedTicketResponse } from '../../payments/types/payment.types';
import { IssuedTicketCard } from '../../payments/components/IssuedTicketCard';

export const OrderDetailPage: React.FC = () => {
  const { orderId, id } = useParams<{ orderId?: string; id?: string }>();
  const activeOrderId = orderId || id;

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [orderTickets, setOrderTickets] = useState<TicketItemResponse[]>([]);
  const [issuedTickets, setIssuedTickets] = useState<IssuedTicketResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPayingVnPay, setIsPayingVnPay] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);

  const fetchOrderDetail = useCallback(async () => {
    if (!activeOrderId) return;
    setIsLoading(true);
    setError(null);

    try {
      const data = await orderApi.getOrderById(activeOrderId);
      setOrder(data);
      if (data.issuedTickets && data.issuedTickets.length > 0) {
        setIssuedTickets(data.issuedTickets);
      }
    } catch {
      setError('Không tìm thấy thông tin đơn hàng hoặc bạn không có quyền xem đơn hàng này.');
    } finally {
      setIsLoading(false);
    }
  }, [activeOrderId]);

  useEffect(() => {
    fetchOrderDetail();
  }, [fetchOrderDetail]);

  // Tự động tải danh sách mã QR vé điện tử khi đơn hàng đã thanh toán thành công
  useEffect(() => {
    if (order?.status === 'Paid' && activeOrderId) {
      // 1. Tải IssuedTickets (E-Ticket chuẩn Buổi 24 & 25)
      paymentApi
        .getIssuedTickets(activeOrderId)
        .then((data) => {
          if (data && data.length > 0) {
            setIssuedTickets(data);
          }
        })
        .catch(() => {});

      // 2. Tải vé trong ví nếu có
      ticketApi
        .getTicketsByOrder(activeOrderId)
        .then((data) => setOrderTickets(data))
        .catch(() => {});
    }
  }, [order?.status, activeOrderId]);

  const handlePayWithVnPay = async () => {
    if (!order?.orderId) return;
    setIsPayingVnPay(true);
    const toastId = toast.loading('Đang khởi tạo liên kết thanh toán VNPay Sandbox...');
    try {
      const res = await paymentApi.createPaymentUrl(order.orderId);
      if (res && res.paymentUrl) {
        toast.success('Đang chuyển hướng đến cổng thanh toán VNPay...', { id: toastId });
        window.location.href = res.paymentUrl;
      } else {
        toast.error('Không nhận được đường dẫn thanh toán từ hệ thống.', { id: toastId });
      }
    } catch {
      toast.dismiss(toastId);
    } finally {
      setIsPayingVnPay(false);
    }
  };

  const handleCopyOrderId = () => {
    if (order?.orderId) {
      navigator.clipboard.writeText(order.orderId);
      toast.success('Đã sao chép mã đơn hàng!');
    }
  };

  const handleExpire = () => {
    setOrder((prev) => (prev ? { ...prev, status: 'Expired' } : null));
    toast.error('Thời hạn giữ vé đã kết thúc. Đơn hàng đã quá hạn!');
  };

  const handleCancelSuccess = (updatedOrder: OrderResponse) => {
    setOrder(updatedOrder);
  };

  if (isLoading) {
    return (
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse space-y-6">
        <div className="h-4 w-32 bg-[#E4E4E7] rounded" />
        <div className="h-24 w-full bg-[#E4E4E7] rounded-xl" />
        <div className="h-64 w-full bg-[#E4E4E7] rounded-xl" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#000000]">Không thể tải đơn hàng</h1>
        <p className="text-sm text-[#71717A] mt-2 max-w-md mx-auto">
          {error || 'Đơn hàng không tồn tại hoặc phiên làm việc đã hết hạn.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/my-orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Lịch sử đơn hàng
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] rounded-md transition-colors"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  // Render Status Badge chuẩn ngữ nghĩa
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            <Clock className="w-3.5 h-3.5" /> Chờ thanh toán
          </span>
        );
      case 'Paid':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
            <CheckCircle2 className="w-3.5 h-3.5" /> Đã thanh toán
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#F4F4F5] text-[#71717A] border border-[#E4E4E7]">
            <Ban className="w-3.5 h-3.5" /> Đã hủy
          </span>
        );
      case 'Expired':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FCA5A5]">
            <AlertCircle className="w-3.5 h-3.5" /> Quá hạn giữ vé
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7]">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7] py-8 sm:py-10">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/my-orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#71717A] hover:text-[#000000] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Danh sách đơn hàng của tôi
          </Link>

          <Link
            to="/"
            className="text-xs font-semibold text-[#2DC275] hover:text-[#26AD67] transition-colors"
          >
            Khám phá thêm sự kiện
          </Link>
        </div>

        {/* 1. Đồng hồ đếm ngược 15 phút (Nếu đang Pending) */}
        {order.status === 'Pending' && (
          <OrderCountdown
            createdAt={order.createdAt}
            status={order.status}
            onExpire={handleExpire}
            holdMinutes={15}
          />
        )}

        {/* Thông báo hủy đơn (Nếu Cancelled) */}
        {order.status === 'Cancelled' && (
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 sm:p-5 flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F4F4F5] text-[#71717A] flex items-center justify-center shrink-0">
              <Ban className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <h4 className="font-bold text-[#18181B]">Đơn hàng này đã bị hủy</h4>
              <p className="text-[#71717A] mt-0.5">
                Thời gian hủy: {formatDateTime(order.cancelledAt || undefined)}
              </p>
              {order.cancelReason && (
                <p className="text-[#71717A] mt-1 italic">
                  Lý do: &ldquo;{order.cancelReason}&rdquo;
                </p>
              )}
            </div>
          </div>
        )}

        {/* 2. Thẻ Chi tiết Đơn hàng Chính */}
        <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden shadow-xs">
          {/* Header Đơn hàng */}
          <div className="p-6 border-b border-[#F4F4F5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#71717A]">
                  Mã đơn hàng
                </span>
                {renderStatusBadge(order.status)}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-mono text-base font-extrabold text-[#000000]">
                  #{order.orderId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="p-1 text-[#71717A] hover:text-[#000000] rounded hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                  title="Sao chép mã đơn hàng"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs text-[#71717A] space-y-1">
              <div className="flex items-center sm:justify-end gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2DC275]" />
                <span>Ngày tạo: {formatDateTime(order.createdAt)}</span>
              </div>
              <p>Khách hàng: <span className="font-semibold text-[#18181B]">{order.userName || 'Customer'}</span></p>
            </div>
          </div>

          {/* Danh sách các vé trong đơn hàng */}
          <div className="p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#000000] flex items-center gap-2">
              <Ticket className="w-4 h-4 text-[#2DC275]" />
              Chi tiết vé đã đặt
            </h3>

            <div className="border border-[#E4E4E7] rounded-lg overflow-hidden">
              <div className="bg-[#FAFAFA] border-b border-[#E4E4E7] px-4 py-2.5 text-xs font-bold text-[#71717A] grid grid-cols-12">
                <span className="col-span-6 sm:col-span-5">Hạng vé</span>
                <span className="col-span-2 text-right">Đơn giá</span>
                <span className="col-span-2 text-center">Số lượng</span>
                <span className="col-span-2 sm:col-span-3 text-right">Thành tiền</span>
              </div>

              <div className="divide-y divide-[#F4F4F5]">
                {order.details.map((item, index) => (
                  <div
                    key={index}
                    className="px-4 py-3 text-xs text-[#18181B] grid grid-cols-12 items-center hover:bg-[#FAFAFA] transition-colors"
                  >
                    <div className="col-span-6 sm:col-span-5">
                      <span className="font-bold text-sm text-[#000000] block">
                        {item.ticketTypeName || 'Hạng vé sự kiện'}
                      </span>
                      <span className="text-[11px] text-[#71717A]">
                        Mã vé: {item.ticketTypeId.slice(0, 8)}...
                      </span>
                    </div>

                    <div className="col-span-2 text-right font-medium">
                      {formatCurrency(item.price)}
                    </div>

                    <div className="col-span-2 text-center font-bold">
                      x{item.quantity}
                    </div>

                    <div className="col-span-2 sm:col-span-3 text-right font-extrabold text-[#000000]">
                      {formatCurrency(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tổng kết thanh toán & Nút hành động */}
          <div className="bg-[#FAFAFA] border-t border-[#E4E4E7] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-xs text-[#71717A] block">Tổng thanh toán</span>
              <span className="text-2xl font-extrabold text-[#000000] tracking-tight">
                {formatCurrency(order.totalPrice)}
              </span>
              <p className="text-[11px] text-[#71717A]">
                Đã bao gồm VAT và mọi chi phí dịch vụ nền tảng FlashTicket.
              </p>
            </div>

            {/* Các nút hành động theo trạng thái */}
            <div className="flex flex-wrap items-center gap-3">
              {order.status === 'Pending' && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsCancelModalOpen(true)}
                    className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] hover:border-[#FCA5A5] transition-colors cursor-pointer"
                  >
                    Hủy đơn hàng
                  </button>

                  <button
                    type="button"
                    disabled={isPayingVnPay}
                    onClick={handlePayWithVnPay}
                    className="px-6 py-2.5 rounded-lg font-bold text-xs text-white bg-[#005BAA] hover:bg-[#004885] transition-all active:scale-[0.98] flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{isPayingVnPay ? 'Đang tạo link VNPay...' : 'Thanh toán ngay qua VNPay'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {order.status === 'Paid' && (
                <div className="flex items-center gap-2 text-xs font-bold text-[#2DC275]">
                  <Sparkles className="w-4 h-4" />
                  <span>Vé đã sẵn sàng cho ngày diễn ra sự kiện!</span>
                </div>
              )}

              {(order.status === 'Cancelled' || order.status === 'Expired') && (
                <Link
                  to="/"
                  className="px-5 py-2.5 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-colors inline-flex items-center gap-1.5"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Tìm sự kiện khác</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* 3. Danh sách Vé điện tử & Mã QR Check-in (Khi đơn hàng đã thanh toán thành công) */}
        {order.status === 'Paid' && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#000000] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2DC275]" />
                  Vé điện tử của bạn ({issuedTickets.length || orderTickets.length} vé)
                </h3>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Xuất trình mã QR dưới đây tại quầy để đổi vé cứng hoặc check-in vào cửa sự kiện.
                </p>
              </div>

              <Link
                to="/my-tickets"
                className="text-xs font-bold text-[#2DC275] hover:text-[#26AD67] transition-colors flex items-center gap-1"
              >
                <span>Xem tất cả trong ví</span>
                <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
              </Link>
            </div>

            {issuedTickets.length > 0 ? (
              <div className="space-y-4">
                {issuedTickets.map((t) => (
                  <IssuedTicketCard key={t.id} ticket={t} />
                ))}
              </div>
            ) : orderTickets.length > 0 ? (
              <div className="space-y-4">
                {orderTickets.map((t) => (
                  <ETicketCard
                    key={t.id}
                    ticket={t}
                    onTicketUpdated={(updated) =>
                      setOrderTickets((prev) =>
                        prev.map((item) => (item.id === updated.id ? updated : item))
                      )
                    }
                    onTicketTransferred={(transferredId) =>
                      setOrderTickets((prev) =>
                        prev.filter((item) => item.id !== transferredId)
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="p-8 text-center bg-white rounded-xl border border-[#E4E4E7] text-xs text-[#71717A]">
                Đang chuẩn bị mã QR vé của bạn...
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal xác nhận hủy vé */}
      <CancelOrderModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        orderId={order.orderId}
        onSuccess={handleCancelSuccess}
      />
    </div>
  );
};

