import React, { useState } from 'react';
import { X, Download, Loader2, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { eventApi } from '../../events/api/eventApi';
import {
  exportEventFullWorkbookXLSX,
  exportEventTicketsXLSX,
  exportEventFinancialXLSX,
} from '../utils/exportEventExcel';

interface ExportEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventTitle: string;
}

export const ExportEventModal: React.FC<ExportEventModalProps> = ({
  isOpen,
  onClose,
  eventId,
  eventTitle,
}) => {
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [isExportingTickets, setIsExportingTickets] = useState(false);
  const [isExportingFinance, setIsExportingFinance] = useState(false);

  const isBusy = isExportingAll || isExportingTickets || isExportingFinance;

  if (!isOpen || !eventId) return null;

  // 1. Xuất TRỌN BỘ 2 SHEET trong 1 file Excel .xlsx
  const handleExportFullWorkbook = async () => {
    setIsExportingAll(true);
    const toastId = toast.loading('Đang khởi tạo sổ sách Excel 2 Sheet...');
    try {
      const [ticketsData, eventDetail] = await Promise.all([
        adminApi.getEventTicketOperations(eventId, { pageSize: 10000, pageIndex: 1 }),
        eventApi.getEventById(eventId),
      ]);

      const ticketsList = ticketsData.tickets?.items || [];
      exportEventFullWorkbookXLSX(eventDetail, ticketsData, ticketsList, 0.05);

      toast.success('Đã xuất thành công file Excel (.xlsx) gồm 2 Sheet!', { id: toastId });
    } catch {
      toast.error('Không thể lập sổ sách Excel. Vui lòng kiểm tra lại!', { id: toastId });
    } finally {
      setIsExportingAll(false);
    }
  };

  // 2. Xuất riêng Sheet Danh sách vé & check-in (.xlsx)
  const handleExportTickets = async () => {
    setIsExportingTickets(true);
    const toastId = toast.loading('Đang chuẩn bị dữ liệu danh sách vé & check-in...');
    try {
      const data = await adminApi.getEventTicketOperations(eventId, {
        pageSize: 10000,
        pageIndex: 1,
      });

      const ticketsList = data.tickets?.items || [];
      if (ticketsList.length === 0) {
        toast.error('Sự kiện này hiện chưa có vé nào được phát hành hoặc đặt mua!', { id: toastId });
        return;
      }

      exportEventTicketsXLSX(data, ticketsList);
      toast.success(`Đã xuất ${ticketsList.length} vé ra tệp Excel (.xlsx)!`, { id: toastId });
    } catch {
      toast.error('Không thể xuất danh sách vé. Vui lòng thử lại sau!', { id: toastId });
    } finally {
      setIsExportingTickets(false);
    }
  };

  // 3. Xuất riêng Sheet Quyết toán doanh thu (.xlsx)
  const handleExportFinance = async () => {
    setIsExportingFinance(true);
    const toastId = toast.loading('Đang lập bảng đối soát tài chính...');
    try {
      const eventDetail = await eventApi.getEventById(eventId);
      if (!eventDetail || !eventDetail.tickets || eventDetail.tickets.length === 0) {
        toast.error('Sự kiện này chưa có dữ liệu hạng vé để quyết toán!', { id: toastId });
        return;
      }

      exportEventFinancialXLSX(eventDetail, 0.05);
      toast.success('Đã xuất báo cáo đối soát & quyết toán ra tệp Excel (.xlsx)!', { id: toastId });
    } catch {
      toast.error('Không thể lập báo cáo tài chính. Vui lòng thử lại sau!', { id: toastId });
    } finally {
      setIsExportingFinance(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={!isBusy ? onClose : undefined}
      />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-[#E4E4E7] z-10 animate-in fade-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Đóng"
          className="absolute top-5 right-5 text-[#71717A] hover:text-[#000000] p-1 rounded-md hover:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="pb-4 border-b border-[#E4E4E7]">
          <h2 className="text-xl font-extrabold text-[#000000] tracking-tight">
            Xuất Báo Cáo Excel Sự Kiện
          </h2>
          <p className="text-xs text-[#71717A] mt-1 font-medium truncate">
            Sự kiện: <span className="font-bold text-[#18181B]">{eventTitle}</span>
          </p>
        </div>

        {/* PRIMARY CTA: Trọn bộ 2 Sheet trong 1 Workbook Excel */}
        <div className="mt-5 p-4 rounded-xl border-2 border-[#2DC275] bg-[#EAFBF2]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#2DC275]" />
              <span className="font-extrabold text-sm text-[#000000]">
                Trọn Bộ Sổ Sách Excel (.xlsx)
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2DC275] text-[#000000]">
                2 Sheet
              </span>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Tải 1 file Excel duy nhất tích hợp cả <strong>Sheet 1 (Quyết toán tài chính)</strong> và <strong>Sheet 2 (Danh sách vé & Check-in)</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportFullWorkbook}
            disabled={isBusy}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isExportingAll ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Tải trọn bộ 2 Sheet</span>
              </>
            )}
          </button>
        </div>

        {/* Hoặc tải riêng từng file */}
        <div className="mt-4 pt-3 border-t border-[#F4F4F5]">
          <span className="text-[11px] font-bold text-[#71717A] uppercase tracking-wider block mb-3">
            Hoặc tải lẻ từng phân hệ:
          </span>

          <div className="space-y-3">
            {/* Sheet 1: Danh sách vé & check-in */}
            <div className="p-3.5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] hover:border-[#2DC275] transition-all flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="font-bold text-xs text-[#000000] block">
                  Sheet Danh Sách Vé & Check-in (.xlsx)
                </span>
                <p className="text-[11px] text-[#71717A]">
                  Chi tiết 13 cột: Mã vé, người mua, token check-in, tình trạng vào cổng.
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportTickets}
                disabled={isBusy}
                className="shrink-0 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] transition-all cursor-pointer disabled:opacity-50"
              >
                {isExportingTickets ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 text-[#2DC275]" />
                    <span>Tải sheet vé</span>
                  </>
                )}
              </button>
            </div>

            {/* Sheet 2: Quyết toán tài chính */}
            <div className="p-3.5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] hover:border-[#2DC275] transition-all flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="font-bold text-xs text-[#000000] block">
                  Sheet Quyết Toán & Đối Soát Doanh Thu (.xlsx)
                </span>
                <p className="text-[11px] text-[#71717A]">
                  Doanh thu từng hạng vé, chiết khấu sàn (5%) và số tiền thực nhận chi trả BTC.
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportFinance}
                disabled={isBusy}
                className="shrink-0 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] transition-all cursor-pointer disabled:opacity-50"
              >
                {isExportingFinance ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 text-[#2DC275]" />
                    <span>Tải sheet tài chính</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Note footer */}
        <div className="mt-5 pt-3.5 border-t border-[#F4F4F5] flex items-center justify-between text-[11px] text-[#71717A]">
          <span className="flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2DC275]" /> Định dạng Microsoft Excel Workbook chuẩn (.xlsx)
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="font-semibold text-[#71717A] hover:text-[#000000] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
