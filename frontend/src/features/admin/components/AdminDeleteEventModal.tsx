import React, { useState } from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import type { EventSummaryDto } from '../../events/types/event.types';

interface AdminDeleteEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  event: EventSummaryDto | null;
}

export const AdminDeleteEventModal: React.FC<AdminDeleteEventModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  event,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !event) return null;

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await adminApi.deleteEvent(event.id);
      toast.success(`Đã xóa sự kiện "${event.title}" thành công!`);
      onSuccess();
      onClose();
    } catch {
      toast.error('Không thể xóa sự kiện vào lúc này. Vui lòng thử lại!');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={!isDeleting ? onClose : undefined}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#E4E4E7] z-10">
        <button
          type="button"
          onClick={onClose}
          disabled={isDeleting}
          aria-label="Đóng"
          className="absolute top-4 right-4 text-[#71717A] hover:text-[#000000] p-1 rounded-md hover:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#000000]">
              Xác Nhận Xóa Sự Kiện?
            </h3>
            <p className="text-xs text-[#71717A] mt-1 leading-relaxed">
              Bạn có chắc chắn muốn xóa sự kiện{' '}
              <strong className="text-[#000000] font-bold">
                &ldquo;{event.title}&rdquo;
              </strong>
              ? Sự kiện sẽ được gỡ bỏ khỏi sàn và ngừng mọi hoạt động bán vé.
            </p>
          </div>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] text-xs space-y-1">
          <div className="flex justify-between text-[#71717A]">
            <span>Mã sự kiện:</span>
            <span className="font-mono text-[#000000] font-semibold">{event.id.slice(0, 8)}...</span>
          </div>
          <div className="flex justify-between text-[#71717A]">
            <span>Địa điểm:</span>
            <span className="text-[#000000] font-medium truncate max-w-[200px]">{event.location}</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2.5 text-xs font-bold text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] rounded-lg transition-colors cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={isDeleting}
            className="px-4 py-2.5 text-xs font-bold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Đang xóa sự kiện...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Xác nhận Xóa</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

