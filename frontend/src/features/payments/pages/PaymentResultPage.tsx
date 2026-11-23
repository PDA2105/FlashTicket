import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Ticket,
  ArrowRight,
  RotateCcw,
  Home,
  ShieldCheck,
  CreditCard,
  Building2,
  Calendar,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';
import { axiosClient } from '../../../api/axiosClient';

export const PaymentResultPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isVerifying, setIsVerifying] = useState<boolean>(true);
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);

  const responseCode = searchParams.get('vnp_ResponseCode') || '';
  const txnRef = searchParams.get('vnp_TxnRef') || '';
  const amountStr = searchParams.get('vnp_Amount') || '0';
  const bankCode = searchParams.get('vnp_BankCode') || '';
  const bankTranNo = searchParams.get('vnp_BankTranNo') || '';
  const transactionNo = searchParams.get('vnp_TransactionNo') || '';
  const payDateStr = searchParams.get('vnp_PayDate') || '';
  const orderInfo = searchParams.get('vnp_OrderInfo') || '';

  const isSuccess = responseCode === '00';
  const amount = Number(amountStr) / 100;

  // Tự động gửi tham số kèm chữ ký HMAC-SHA512 sang Backend để kích hoạt IPN và phát hành vé
  useEffect(() => {
    if (isSuccess && window.location.search) {
      setIsVerifying(true);
      axiosClient
        .get<unknown, { rspCode: string; message: string }>(`/payments/vnpay-ipn${window.location.search}`)
        .then((res) => {
          if (res?.rspCode === '00' || res?.rspCode === '02') {
            setIsConfirmed(true);
          }
        })
        .catch(() => {})
        .finally(() => {
          setIsVerifying(false);
        });
    } else {
      setIsVerifying(false);
    }
  }, [isSuccess]);

  // Giải mã ngày thanh toán từ format yyyyMMddHHmmss
  const formatVnPayDate = (raw: string) => {
    if (!raw || raw.length < 14) return 'N/A';
    const year = raw.substring(0, 4);
    const month = raw.substring(4, 6);
    const day = raw.substring(6, 8);
    const hour = raw.substring(8, 10);
    const minute = raw.substring(10, 12);
    const second = raw.substring(12, 14);
    return `${hour}:${minute}:${second} - ${day}/${month}/${year}`;
  };

  // Tra cứu mô tả mã phản hồi VNPay
  const getVnPayMessage = (code: string): string => {
    switch (code) {
      case '00':
        return 'Giao dịch thành công. Cổng thanh toán VNPay đã xác nhận hợp lệ!';
      case '07':
        return 'Trừ tiền thành công. Giao dịch bị nghi ngờ gian lận.';
      case '09':
        return 'Thẻ/Tài khoản chưa đăng ký dịch vụ Internet Banking tại ngân hàng.';
      case '10':
        return 'Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.';
      case '11':
        return 'Đã hết hạn chờ thanh toán. Xin vui lòng thực hiện lại giao dịch.';
      case '12':
        return 'Thẻ/Tài khoản của khách hàng bị khóa.';
      case '13':
        return 'Quý khách nhập sai mật khẩu xác thực giao dịch (OTP).';
      case '24':
        return 'Khách hàng đã hủy giao dịch thanh toán.';
      case '51':
        return 'Tài khoản của quý khách không đủ số dư để thực hiện giao dịch.';
      case '65':
        return 'Tài khoản của quý khách đã vượt quá hạn mức giao dịch trong ngày.';
      case '75':
        return 'Ngân hàng thanh toán đang bảo trì hệ thống.';
      case '97':
        return 'Chữ ký số dữ liệu không hợp lệ (Checksum failed).';
      default:
        return 'Giao dịch không thành công hoặc đã phát sinh lỗi trong quá trình xử lý.';
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="bg-white max-w-xl w-full rounded-2xl border border-[#E4E4E7] shadow-lg overflow-hidden">
        {/* Banner trạng thái */}
        <div
          className={`p-8 text-center ${
            isSuccess ? 'bg-[#ECFDF5] border-b border-[#A7F3D0]' : 'bg-[#FEF2F2] border-b border-[#FCA5A5]'
          }`}
        >
          <div className="flex justify-center mb-4">
            {isSuccess ? (
              <div className="w-16 h-16 rounded-full bg-[#10B981] text-white flex items-center justify-center shadow-md animate-bounce">
                <CheckCircle2 className="w-9 h-9" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#EF4444] text-white flex items-center justify-center shadow-md">
                <XCircle className="w-9 h-9" />
              </div>
            )}
          </div>

          <h1
            className={`text-2xl font-black tracking-tight ${
              isSuccess ? 'text-[#065F46]' : 'text-[#991B1B]'
            }`}
          >
            {isSuccess ? 'Thanh toán VNPay Thành Công!' : 'Thanh toán Chưa Hoàn Tất'}
          </h1>
          <p
            className={`text-xs mt-2 max-w-md mx-auto ${
              isSuccess ? 'text-[#047857]' : 'text-[#B91C1C]'
            }`}
          >
            {getVnPayMessage(responseCode)}
          </p>

          {isSuccess && (
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/80 border border-[#A7F3D0] text-[#065F46]">
              {isVerifying ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10B981]" />
                  <span>Đang xác thực chữ ký và phát hành vé điện tử...</span>
                </>
              ) : isConfirmed ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Vé điện tử QR Code đã được cấp thành công!</span>
                </>
              ) : (
                <span>Đã tiếp nhận giao dịch từ VNPay</span>
              )}
            </div>
          )}
        </div>

        {/* Bảng chi tiết giao dịch */}
        <div className="p-6 sm:p-8 space-y-4">
          <div className="bg-[#FAFAFA] rounded-xl border border-[#E4E4E7] p-4 divide-y divide-[#F4F4F5] text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#71717A] flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5 text-[#2DC275]" /> Mã đơn hàng:
              </span>
              <span className="font-mono font-bold text-[#18181B] text-sm">
                #{txnRef || 'N/A'}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-[#71717A] flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#2DC275]" /> Số tiền thanh toán:
              </span>
              <span className="font-extrabold text-[#000000] text-base">
                {formatCurrency(amount)}
              </span>
            </div>

            {transactionNo && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[#71717A]">Mã giao dịch VNPay:</span>
                <span className="font-mono font-semibold text-[#18181B]">{transactionNo}</span>
              </div>
            )}

            {bankCode && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[#71717A] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#71717A]" /> Ngân hàng thanh toán:
                </span>
                <span className="font-bold text-[#18181B]">{bankCode} {bankTranNo ? `(${bankTranNo})` : ''}</span>
              </div>
            )}

            {payDateStr && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[#71717A] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#71717A]" /> Thời gian giao dịch:
                </span>
                <span className="text-[#18181B] font-medium">{formatVnPayDate(payDateStr)}</span>
              </div>
            )}

            {orderInfo && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[#71717A]">Nội dung chuyển khoản:</span>
                <span className="text-[#18181B] font-medium">{decodeURIComponent(orderInfo)}</span>
              </div>
            )}
          </div>

          {/* Lưu ý tính lũy đẳng IPN */}
          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-[11px] text-[#64748B] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2DC275] shrink-0 mt-0.5" />
            <span>
              Hệ thống sử dụng cơ chế bảo mật Webhook IPN Backend-to-Backend để phát hành vé điện tử chính xác ngay khi VNPay xác nhận, loại bỏ nguy cơ trùng lặp giao dịch.
            </span>
          </div>

          {/* Nút điều hướng */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            {isSuccess ? (
              <>
                <Link
                  to={txnRef ? `/orders/${txnRef}` : '/my-orders'}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-xs text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 shadow-sm text-center"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Xem Chi Tiết Đơn Hàng & Vé QR</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/"
                  className="py-3 px-4 rounded-xl font-semibold text-xs text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] transition-all flex items-center justify-center gap-1.5 text-center"
                >
                  <Home className="w-4 h-4 text-[#71717A]" />
                  <span>Trang chủ</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to={txnRef ? `/orders/${txnRef}` : '/my-orders'}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-xs text-white bg-[#18181B] hover:bg-[#27272A] transition-all flex items-center justify-center gap-1.5 text-center"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Quay Lại Đơn Hàng & Thử Lại</span>
                </Link>

                <Link
                  to="/"
                  className="py-3 px-4 rounded-xl font-semibold text-xs text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] transition-all flex items-center justify-center gap-1.5 text-center"
                >
                  <Home className="w-4 h-4 text-[#71717A]" />
                  <span>Trang chủ</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
