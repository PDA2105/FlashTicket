import React, { useEffect, useState, useRef } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { parseUtcDate } from '../../../utils/formatters';

interface OrderCountdownProps {
  createdAt: string;
  status: string;
  onExpire?: () => void;
  holdMinutes?: number;
}

export const OrderCountdown: React.FC<OrderCountdownProps> = ({
  createdAt,
  status,
  onExpire,
  holdMinutes = 15,
}) => {
  const calculateRemainingSeconds = () => {
    try {
      // Phân tích ngày giờ an toàn UTC chuẩn hóa
      const createdDate = parseUtcDate(createdAt);
      const createdTime = createdDate.getTime();
      const expireTime = createdTime + holdMinutes * 60 * 1000;
      const remainingMs = expireTime - Date.now();
      return Math.max(0, Math.floor(remainingMs / 1000));
    } catch {
      return 0;
    }
  };

  const [remainingSeconds, setRemainingSeconds] = useState<number>(calculateRemainingSeconds);
  const onExpireCalled = useRef<boolean>(false);

  useEffect(() => {
    // Chỉ đếm ngược khi đơn hàng ở trạng thái Chờ thanh toán (Pending)
    if (status !== 'Pending') {
      return;
    }

    // Cập nhật lại số giây ngay khi createdAt hoặc status thay đổi
    setRemainingSeconds(calculateRemainingSeconds());

    const interval = setInterval(() => {
      const secondsLeft = calculateRemainingSeconds();
      setRemainingSeconds(secondsLeft);

      if (secondsLeft <= 0 && !onExpireCalled.current) {
        onExpireCalled.current = true;
        clearInterval(interval);
        if (onExpire) {
          onExpire();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [createdAt, status, holdMinutes]);

  if (status !== 'Pending') {
    return null;
  }

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const isUrgent = remainingSeconds <= 180 && remainingSeconds > 0; // Dưới 3 phút
  const isExpired = remainingSeconds <= 0;

  // Tính phần trăm thời gian còn lại
  const totalSeconds = holdMinutes * 60;
  const percentRemaining = Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100));

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 transition-all duration-300 ${
        isExpired
          ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#DC2626]'
          : isUrgent
          ? 'bg-[#FEF2F2] border-[#F87171] text-[#DC2626] shadow-sm ring-1 ring-[#DC2626]/20 animate-pulse'
          : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              isExpired || isUrgent
                ? 'bg-[#FEE2E2] text-[#DC2626]'
                : 'bg-[#FEF3C7] text-[#D97706]'
            }`}
          >
            {isExpired ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <Clock className="w-5 h-5 animate-spin-slow" />
            )}
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider">
              {isExpired
                ? 'Thời hạn giữ vé đã kết thúc'
                : 'Thời gian giữ vé còn lại'}
            </h4>
            <p className="text-xs text-[#71717A] mt-0.5">
              {isExpired
                ? 'Vé đã được hệ thống thu hồi và hoàn trả vào kho mở bán.'
                : `Vui lòng hoàn tất thanh toán trong vòng ${holdMinutes} phút.`}
            </p>
          </div>
        </div>

        {/* Khối hiển thị đồng hồ thời gian số */}
        <div className="flex items-center gap-2 self-end sm:self-center">
          <span
            className={`font-mono text-2xl sm:text-3xl font-extrabold tracking-wider ${
              isExpired || isUrgent ? 'text-[#DC2626]' : 'text-[#B45309]'
            }`}
          >
            {formattedTime}
          </span>
        </div>
      </div>

      {/* Thanh tiến trình thời gian giữ vé */}
      {!isExpired && (
        <div className="mt-3 w-full bg-[#E4E4E7] h-1.5 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ${
              isUrgent ? 'bg-[#DC2626]' : 'bg-[#D97706]'
            }`}
            style={{ width: `${percentRemaining}%` }}
          />
        </div>
      )}
    </div>
  );
};
