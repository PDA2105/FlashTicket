import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  CheckCircle2,
  QrCode,
  Building2,
  User,
  CreditCard,
  FileText,
  Loader2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { orderApi } from '../api/orderApi';
import type { OrderResponse } from '../types/order.types';
import { formatCurrency } from '../../../utils/formatters';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderResponse;
  onSuccess: (updatedOrder: OrderResponse) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  order,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  // Cấu hình thông tin nhận tiền Vietcombank
  const bankInfo = {
    bankName: 'Vietcombank',
    bankFullName: 'Ngân hàng TMCP Ngoại thương Việt Nam',
    accountNumber: '1031573463',
    accountName: 'PHAM DUY ANH',
  };

  // Cú pháp nội dung chuyển khoản: FT + 8 ký tự đầu của orderId (bỏ dấu gạch nối)
  const transferContent = `FT${order.orderId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
  const amount = Math.round(order.totalPrice);

  // URL VietQR QuickLink chuẩn Napas247
  const vietQrUrl = `https://img.vietqr.io/image/vietcombank-${bankInfo.accountNumber}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(
    transferContent
  )}&accountName=${encodeURIComponent(bankInfo.accountName)}`;

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`Đã sao chép ${fieldName}!`);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const handleConfirmPayment = async () => {
    setIsSubmitting(true);
    try {
      const response = await orderApi.payOrder(order.orderId);
      toast.success('Xác nhận thanh toán thành công! Vé sự kiện đã sẵn sàng trong tài khoản của bạn.');
      onSuccess(response);
      onClose();
    } catch {
      // Axios interceptor đã bóc tách thông báo lỗi tiếng Việt
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-[#E4E4E7] overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#000000] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2DC275]/20 text-[#2DC275] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Thanh toán qua VietQR</h3>
              <p className="text-[11px] text-[#A1A1AA]">
                Mã đơn hàng: #{order.orderId.slice(0, 8)}...
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 text-[#A1A1AA] hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Top Banner Guide */}
          <div className="p-3.5 bg-[#EAFBF2] border border-[#A7F3D0] rounded-xl flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-[#2DC275] shrink-0" />
            <p className="text-xs text-[#18181B] font-medium leading-relaxed">
              Mở ứng dụng ngân hàng hoặc ví điện tử bất kỳ, chọn <strong className="text-[#000000]">Quét mã QR</strong> để chuyển tiền nhanh 24/7 không cần nhập thông tin.
            </p>
          </div>

          {/* Grid Layout: QR Code + Transfer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            {/* Left: Dynamic VietQR Image */}
            <div className="sm:col-span-5 flex flex-col items-center">
              <div className="p-2.5 bg-white border-2 border-[#2DC275] rounded-2xl shadow-sm relative group">
                <img
                  src={vietQrUrl}
                  alt="VietQR Payment Code"
                  className="w-44 h-auto rounded-lg object-contain mx-auto"
                  loading="eager"
                />
              </div>
              <span className="text-[11px] text-[#71717A] mt-2 flex items-center gap-1 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2DC275]" /> Chuẩn Napas247 bảo mật
              </span>
            </div>

            {/* Right: Manual Transfer Information Cards */}
            <div className="sm:col-span-7 space-y-2.5">
              {/* Ngân hàng */}
              <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#71717A]" />
                  <div>
                    <span className="text-[#71717A] text-[10px] block">Ngân hàng thụ hưởng</span>
                    <strong className="text-[#000000] font-bold text-xs">
                      {bankInfo.bankName}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Số tài khoản */}
              <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#71717A]" />
                  <div>
                    <span className="text-[#71717A] text-[10px] block">Số tài khoản</span>
                    <strong className="text-[#000000] font-mono font-extrabold text-sm tracking-wide">
                      {bankInfo.accountNumber}
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(bankInfo.accountNumber, 'Số tài khoản')}
                  className="p-1.5 text-[#71717A] hover:text-[#000000] hover:bg-[#E4E4E7] rounded-md transition-colors cursor-pointer"
                  title="Sao chép số tài khoản"
                >
                  {copiedField === 'Số tài khoản' ? (
                    <Check className="w-4 h-4 text-[#2DC275]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Tên chủ tài khoản */}
              <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#71717A]" />
                  <div>
                    <span className="text-[#71717A] text-[10px] block">Chủ tài khoản</span>
                    <strong className="text-[#000000] font-bold text-xs uppercase">
                      {bankInfo.accountName}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Số tiền */}
              <div className="p-2.5 rounded-lg bg-[#EAFBF2] border border-[#A7F3D0] flex items-center justify-between text-xs">
                <div>
                  <span className="text-[#71717A] text-[10px] block">Số tiền cần thanh toán</span>
                  <strong className="text-[#000000] font-extrabold text-base">
                    {formatCurrency(amount)}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(amount.toString(), 'Số tiền')}
                  className="p-1.5 text-[#71717A] hover:text-[#000000] hover:bg-[#A7F3D0]/40 rounded-md transition-colors cursor-pointer"
                  title="Sao chép số tiền"
                >
                  {copiedField === 'Số tiền' ? (
                    <Check className="w-4 h-4 text-[#2DC275]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Nội dung chuyển khoản */}
              <div className="p-2.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#D97706]" />
                  <div>
                    <span className="text-[#D97706] text-[10px] font-bold block uppercase tracking-wider">
                      Nội dung chuyển khoản (Bắt buộc)
                    </span>
                    <strong className="text-[#92400E] font-mono font-extrabold text-sm tracking-wider">
                      {transferContent}
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(transferContent, 'Nội dung chuyển khoản')}
                  className="p-1.5 text-[#D97706] hover:text-[#92400E] hover:bg-[#FDE68A] rounded-md transition-colors cursor-pointer"
                  title="Sao chép nội dung chuyển khoản"
                >
                  {copiedField === 'Nội dung chuyển khoản' ? (
                    <Check className="w-4 h-4 text-[#2DC275]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#71717A] italic text-center">
            * Vui lòng giữ nguyên nội dung chuyển khoản <strong>{transferContent}</strong> để hệ thống tự động xác minh đơn hàng nhanh nhất.
          </p>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#FAFAFA] border-t border-[#E4E4E7] flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-[#71717A] hover:text-[#000000] transition-colors cursor-pointer"
          >
            Đóng lại / Thanh toán sau
          </button>

          <button
            type="button"
            onClick={handleConfirmPayment}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-6 py-2.5 rounded-lg font-bold text-xs text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý giao dịch...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Tôi đã chuyển khoản thành công</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

