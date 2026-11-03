import React, { useEffect, useState, useCallback } from 'react';
import {
  DollarSign,
  TrendingUp,
  Percent,
  Ticket,
  Building,
  Download,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import type { FinanceReportResponse } from '../types/admin.types';
import { formatCurrency, formatEventDate } from '../../../utils/formatters';

export const AdminFinancePage: React.FC = () => {
  const [commissionPercent, setCommissionPercent] = useState<number>(5); // 5% mặc định
  const [report, setReport] = useState<FinanceReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchFinanceReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await adminApi.getFinanceReport(commissionPercent / 100);
      setReport(data);
    } catch {
      toast.error('Không thể tải báo cáo tài chính vào lúc này!');
    } finally {
      setIsLoading(false);
    }
  }, [commissionPercent]);

  useEffect(() => {
    fetchFinanceReport();
  }, [fetchFinanceReport]);

  const handleExportCSV = () => {
    if (!report || report.events.length === 0) return;

    const headers = 'Tên Sự Kiện,Địa Điểm,Tổng Vé,Vé Đã Bán,Tỷ Lệ Bán (%),Doanh Thu Gộp (VND),Phí Sàn Thu (VND),Thực Nhận BTC (VND)\n';
    const rows = report.events
      .map(
        (e) =>
          `"${e.eventTitle}","${e.location}",${e.totalTickets},${e.soldTickets},${e.occupancyRate}%,${e.grossRevenue},${e.platformFee},${e.netPayout}`
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `FlashTicket_Finance_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Đã xuất báo cáo tài chính sang tệp CSV!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000000] tracking-tight flex items-center gap-2.5">
            <DollarSign className="w-6 h-6 text-[#2DC275]" />
            Báo Cáo Tài Chính & Chiết Khấu Sàn
          </h1>
          <p className="text-xs text-[#71717A] mt-1">
            Tổng hợp doanh thu gộp, mức chiết khấu nền tảng và số tiền thực nhận chi trả cho từng Ban Tổ Chức sự kiện.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchFinanceReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#18181B] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Cập nhật</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={!report || report.events.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Báo Cáo CSV</span>
          </button>
        </div>
      </div>

      {/* Điều khiển tỷ lệ chiết khấu sàn */}
      <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#71717A] flex items-center gap-1.5">
            <Percent className="w-4 h-4 text-[#2DC275]" />
            Tùy chỉnh tỷ lệ chiết khấu FlashTicket
          </h3>
          <p className="text-xs text-[#18181B] mt-0.5">
            Mức phần trăm hoa hồng nền tảng giữ lại trước khi đối soát và chi trả cho Ban Tổ Chức.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[3, 5, 8, 10].map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => setCommissionPercent(rate)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                commissionPercent === rate
                  ? 'bg-[#18181B] text-[#2DC275] shadow-xs'
                  : 'bg-[#F4F4F5] text-[#71717A] hover:bg-[#E4E4E7] hover:text-[#000000]'
              }`}
            >
              {rate}%
            </button>
          ))}
          <div className="flex items-center gap-1 ml-2 pl-2 border-l border-[#E4E4E7]">
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(Number(e.target.value) || 0)}
              className="w-16 text-xs font-bold p-1.5 rounded-md border border-[#E4E4E7] text-center"
            />
            <span className="text-xs font-bold text-[#71717A]">%</span>
          </div>
        </div>
      </div>

      {/* 4 Thẻ KPI Tài Chính Lớn */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Tổng Doanh Thu Gộp */}
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#71717A]">
            <span className="text-xs font-bold uppercase tracking-wider">Tổng Doanh Thu Gộp</span>
            <div className="w-8 h-8 rounded-lg bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-[#000000] tracking-tight block">
              {formatCurrency(report?.totalGrossRevenue || 0)}
            </span>
            <span className="text-[11px] text-[#71717A] block mt-1">
              Từ {report?.totalEventsCount || 0} sự kiện đang mở bán
            </span>
          </div>
        </div>

        {/* KPI 2: Chiết Khấu Sàn Thu Được */}
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#71717A]">
            <span className="text-xs font-bold uppercase tracking-wider">Phí Sàn FlashTicket ({commissionPercent}%)</span>
            <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-[#D97706] tracking-tight block">
              {formatCurrency(report?.totalPlatformFee || 0)}
            </span>
            <span className="text-[11px] text-[#71717A] block mt-1">
              Doanh thu thực sàn được giữ lại
            </span>
          </div>
        </div>

        {/* KPI 3: Thực Nhận Chi Trả Cho BTC */}
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#71717A]">
            <span className="text-xs font-bold uppercase tracking-wider">Thực Nhận Của BTC</span>
            <div className="w-8 h-8 rounded-lg bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-[#2DC275] tracking-tight block">
              {formatCurrency(report?.totalNetPayout || 0)}
            </span>
            <span className="text-[11px] text-[#71717A] block mt-1">
              Số tiền đối soát và giải ngân cho BTC
            </span>
          </div>
        </div>

        {/* KPI 4: Tổng Vé Đã Bán */}
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#71717A]">
            <span className="text-xs font-bold uppercase tracking-wider">Tổng Vé Đã Bán Ra</span>
            <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] text-[#18181B] flex items-center justify-center">
              <Ticket className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-[#000000] tracking-tight block">
              {(report?.totalTicketsSold || 0).toLocaleString('vi-VN')} vé
            </span>
            <span className="text-[11px] text-[#2DC275] font-semibold block mt-1">
              Thực hiện qua luồng đặt vé an toàn
            </span>
          </div>
        </div>
      </div>

      {/* Bảng Chi Tiết Từng Sự Kiện */}
      <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-[#F4F4F5] flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#000000] flex items-center gap-2">
            <Building className="w-4 h-4 text-[#2DC275]" />
            Bảng Đối Soát Tài Chính Từng Sự Kiện
          </h2>
          <span className="text-xs text-[#71717A]">
            Hiển thị {report?.events.length || 0} sự kiện
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#18181B]">
            <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
              <tr>
                <th className="py-3.5 px-4">Tên Sự Kiện & Địa Điểm</th>
                <th className="py-3.5 px-4 text-center">Tỷ Lệ Bán Vé</th>
                <th className="py-3.5 px-4 text-right">Doanh Thu Gộp</th>
                <th className="py-3.5 px-4 text-right">Phí Sàn ({commissionPercent}%)</th>
                <th className="py-3.5 px-4 text-right">Thực Nhận BTC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#71717A]">
                    Đang tính toán số liệu tài chính...
                  </td>
                </tr>
              ) : !report || report.events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#71717A]">
                    Chưa có sự kiện nào có dữ liệu tài chính.
                  </td>
                </tr>
              ) : (
                report.events.map((item) => (
                  <tr key={item.eventId} className="hover:bg-[#FAFAFA] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-sm text-[#000000] max-w-xs truncate">
                        {item.eventTitle}
                      </div>
                      <div className="text-[11px] text-[#71717A] mt-0.5 truncate max-w-xs">
                        {item.location} • {formatEventDate(item.startTime)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex flex-col items-center">
                        <span className="font-bold text-xs text-[#000000]">
                          {item.soldTickets} / {item.totalTickets} vé
                        </span>
                        <div className="w-24 bg-[#E4E4E7] h-1.5 rounded-full overflow-hidden mt-1">
                          <div
                            className="bg-[#2DC275] h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, item.occupancyRate)}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-semibold text-[#71717A] mt-0.5">
                          {item.occupancyRate}% lấp đầy
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-extrabold text-[#000000] whitespace-nowrap">
                      {formatCurrency(item.grossRevenue)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-[#D97706] whitespace-nowrap">
                      {formatCurrency(item.platformFee)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-black text-[#2DC275] text-sm whitespace-nowrap">
                      {formatCurrency(item.netPayout)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
