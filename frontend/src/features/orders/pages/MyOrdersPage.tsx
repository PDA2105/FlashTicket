import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  PackageCheck,
  Ticket,
  Clock,
  CheckCircle2,
  Ban,
  AlertCircle,
  Eye,
  ArrowRight,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { orderApi } from '../api/orderApi';
import type { OrderResponse } from '../types/order.types';
import type { PagedResult } from '../../../types/api';
import { Pagination } from '../../../components/common/Pagination';
import { CancelOrderModal } from '../components/CancelOrderModal';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';

export const MyOrdersPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const pageIndex = Number(searchParams.get('pageIndex')) || 1;
  const pageSize = 6;

  const [ordersData, setOrdersData] = useState<PagedResult<OrderResponse>>({
    items: [],
    pageIndex: 1,
    pageSize: 6,
    totalCount: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Đơn hàng đang được chọn để mở modal hủy
  const [cancelTargetOrder, setCancelTargetOrder] = useState<OrderResponse | null>(null);

  const fetchMyOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await orderApi.getMyOrders({
        pageIndex,
        pageSize,
        sortBy: 'createdat_desc',
      });
      setOrdersData(response);
    } catch {
      setError('Không thể tải lịch sử đơn hàng. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  }, [pageIndex, pageSize]);

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  const handlePageChange = (newPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('pageIndex', newPage.toString());
    setSearchParams(nextParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelSuccess = (updatedOrder: OrderResponse) => {
    // Cập nhật Optimistic ngay trong danh sách mà không cần reload cả trang
    setOrdersData((prev) => ({
      ...prev,
      items: prev.items.map((o) => (o.orderId === updatedOrder.orderId ? updatedOrder : o)),
    }));
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            <Clock className="w-3 h-3" /> Chờ thanh toán
          </span>
        );
      case 'Paid':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
            <CheckCircle2 className="w-3 h-3" /> Đã thanh toán
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F4F4F5] text-[#71717A] border border-[#E4E4E7]">
            <Ban className="w-3 h-3" /> Đã hủy
          </span>
        );
      case 'Expired':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FCA5A5]">
            <AlertCircle className="w-3 h-3" /> Quá hạn
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7]">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7] py-8 sm:py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#000000] tracking-tight flex items-center gap-2.5">
              <PackageCheck className="w-7 h-7 text-[#2DC275]" />
              Lịch sử Đơn hàng & Vé của tôi
            </h1>
            <p className="text-xs text-[#71717A] mt-1">
              Quản lý các giao dịch đặt chỗ, theo dõi trạng thái thanh toán và thao tác hủy đơn.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fetchMyOrders()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Mua thêm vé</span>
            </Link>
          </div>
        </div>

        {/* Trạng thái lỗi */}
        {error && (
          <div className="rounded-lg p-4 bg-[#FEE2E2] border border-[#FCA5A5] text-xs text-[#DC2626]">
            {error}
          </div>
        )}

        {/* Skeleton Loading */}
        {isLoading && (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map((item) => (
              <div key={item} className="bg-white rounded-xl border border-[#E4E4E7] p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="h-4 w-40 bg-[#E4E4E7] rounded" />
                  <div className="h-6 w-24 bg-[#E4E4E7] rounded-full" />
                </div>
                <div className="h-12 w-full bg-[#E4E4E7] rounded" />
                <div className="h-4 w-32 bg-[#E4E4E7] rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Danh sách rỗng */}
        {!isLoading && ordersData.items.length === 0 && !error && (
          <div className="bg-white rounded-xl border border-[#E4E4E7] p-12 text-center max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mx-auto mb-4">
              <Ticket className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#000000]">Bạn chưa có đơn đặt vé nào</h3>
            <p className="text-xs text-[#71717A] mt-2 leading-relaxed">
              Hãy khám phá các chương trình ca nhạc, kịch và thể thao hấp dẫn trên hệ thống FlashTicket ngay hôm nay!
            </p>
            <div className="mt-6">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all"
              >
                Khám phá sự kiện ngay <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Danh sách Đơn hàng */}
        {!isLoading && ordersData.items.length > 0 && (
          <div className="space-y-4">
            {ordersData.items.map((order) => {
              const totalTickets = order.details.reduce((sum, d) => sum + d.quantity, 0);

              return (
                <div
                  key={order.orderId}
                  className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden hover:border-[#27272A] transition-all shadow-2xs"
                >
                  {/* Top Bar của Card */}
                  <div className="p-4 sm:p-5 border-b border-[#F4F4F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAFAFA]">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-extrabold text-[#000000]">
                        #{order.orderId.slice(0, 13)}...
                      </span>
                      {renderStatusBadge(order.status)}
                    </div>

                    <div className="text-xs text-[#71717A] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#71717A]" />
                      <span>{formatDateTime(order.createdAt)}</span>
                    </div>
                  </div>

                  {/* Body của Card: Danh sách vé & Giá */}
                  <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Tóm tắt các hạng vé */}
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {order.details.map((detail, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F4F4F5] text-[#18181B] border border-[#E4E4E7]"
                          >
                            <Ticket className="w-3 h-3 text-[#2DC275]" />
                            {detail.ticketTypeName || 'Vé sự kiện'} x{detail.quantity}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-[#71717A]">
                        Tổng cộng: <span className="font-bold text-[#18181B]">{totalTickets} vé</span>
                      </p>

                      {order.status === 'Pending' && (
                        <p className="text-[11px] font-semibold text-[#D97706] flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Đang trong thời hạn giữ chỗ 15 phút
                        </p>
                      )}

                      {order.status === 'Cancelled' && order.cancelReason && (
                        <p className="text-[11px] text-[#71717A] italic">
                          Lý do hủy: {order.cancelReason}
                        </p>
                      )}
                    </div>

                    {/* Cột Tổng tiền & Các nút hành động */}
                    <div className="flex items-center justify-between md:justify-end gap-4 pt-3 md:pt-0 border-t md:border-t-0 border-[#F4F4F5]">
                      <div className="text-left md:text-right">
                        <span className="text-[10px] uppercase font-bold text-[#71717A] block leading-none">
                          Tổng tiền
                        </span>
                        <span className="text-lg font-extrabold text-[#000000] mt-0.5 block">
                          {formatCurrency(order.totalPrice)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Nút Hủy đơn chỉ hiển thị khi đơn còn Pending */}
                        {order.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => setCancelTargetOrder(order)}
                            className="px-3 py-1.5 rounded-md border border-[#FCA5A5] text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                          >
                            Hủy đơn
                          </button>
                        )}

                        <Link
                          to={`/orders/${order.orderId}`}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Phân trang */}
            <Pagination
              pageIndex={ordersData.pageIndex}
              totalPages={ordersData.totalPages}
              totalCount={ordersData.totalCount}
              pageSize={ordersData.pageSize}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>

      {/* Modal Hủy Đơn Hàng */}
      {cancelTargetOrder && (
        <CancelOrderModal
          isOpen={!!cancelTargetOrder}
          onClose={() => setCancelTargetOrder(null)}
          orderId={cancelTargetOrder.orderId}
          onSuccess={handleCancelSuccess}
        />
      )}
    </div>
  );
};

